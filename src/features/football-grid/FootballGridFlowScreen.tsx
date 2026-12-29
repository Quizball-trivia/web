'use client';

import { markPracticeSearchInUrl } from '@/lib/guest/practiceUrl';
import { GAME_DISCONNECT_NOTICE_MS, useLongDisconnect } from '@/lib/realtime/use-long-disconnect';
import { ResultSeats } from "@/features/online-kit/ResultSeats";
import { fitTitle } from '@/lib/fitTitle';
import { FriendlyStage } from '@/features/stage/FriendlyStage';
import { answerInputProps, composingAnswer, isAndroidSend } from '@/lib/answerKeyboard';

import { StageLabel } from '@/features/stage/StageLabel';
import { GuestResultsCta } from '@/features/friend/components/GuestResultsCta';
import { GUEST_LOBBIES_ENABLED, SEASON_3_ENABLED } from '@/lib/config';
import { useEnsureGuestPrincipal, useRealtimePrincipal } from '@/lib/realtime/realtime-principal';
import { FormEvent, Fragment, useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Check, Clock3, Flag, LoaderCircle, SkipForward, UserRoundSearch, X } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AvatarDisplay } from '@/components/AvatarDisplay';
import { MatchEmotes, SeatEmotes } from '@/features/emotes/MatchEmotes';
import { KarmaVoteNotice } from '@/features/karma/KarmaParts';
import { useMatchKarma } from '@/features/karma/useMatchKarma';
import { LeaveMatchModal } from '@/features/room/LeaveMatchModal';
import { noteFriendGridMatch } from './gridRejoin';
import { useLocale } from '@/contexts/LocaleContext';
import { footballGridAssetUrl } from '@/lib/football-grid/assets';
import { FootballGridPortrait } from './components/FootballGridPortrait';
import { GridSeriesReview } from './GridSeriesReview';
import { GRID_REVIEW_COPY } from './gridReview.copy';
import { GridWinLine } from './components/GridWinLine';
import { CHALLENGE_REVEAL_MS, GridChallengeOverlay, GridChallengeResult, ProveItButton } from './components/GridChallenge';
import { HomeStadiumBackdrop } from '@/features/stadiums/HomeStadiumBackdrop';
import { SearchStage } from '@/features/search-stage/SearchStage';
import { tttScene } from '@/features/search-stage/scenes/ttt';
import { GRID_WIN_LINE_HOLD_MS, gridWinLine } from './winLine';
import { GRID_WALL_WIN_HOLD_MS } from './stage/gridWall';
import { KICK_LAND_MS } from '@/features/stage/stageTiming';
import { gridMissSceneMs } from '@/features/zone-match/dark-arts/moments';
import { LiveGridStage } from './stage/LiveGridStage';
import type { GridMiss } from './stage/GridWallStage';
import {
  type GridTypeaheadPlayer,
  type GridTypeaheadPreparedPlayer,
} from '@/lib/football-grid/typeahead';
import { GridSuggestionRow } from './components/GridSuggestionRow';
import { GRID_FEEDBACK_COPY, fillFeedback, rewardReasonText, type GridFeedbackCopy } from './gridFeedback.copy';
import { isGridPack } from './gridPacks';
import { useGridSuggestions } from '@/lib/football-grid/suggest';
import { usePlayer } from '@/contexts/PlayerContext';
import { useAuthStore } from '@/stores/auth.store';
import type {
  FootballGridClaimState,
  FootballGridCompletionReason,
  FootballGridCompletedPayload,
  FootballGridCriterionView,
  FootballGridState,
  OpponentInfo,
  FootballGridCommandResultPayload,
  FootballGridSeriesInfo,
} from '@/lib/realtime/socket.types';
import type { FootballGridLastGameResult } from '@/stores/footballGrid.store';
import { liveCheckingFor, useFootballGridStore } from '@/stores/footballGrid.store';
import { CheckStatus } from './CheckStatus';
import { AnswerCheck } from '@/features/sky-shot/AnswerCheck';
import { liveCheckCopy, undecidedAnswerNotice } from './liveCheck.copy';
import { useFootballGridAnalytics } from './hooks/useFootballGridAnalytics';
import { useFootballGridAudio } from './hooks/useFootballGridAudio';
import { useFootballGridBoardPreload } from './hooks/useFootballGridBoardPreload';
import { useSelectedCell } from './hooks/useSelectedCell';
import { AuctionAudioControl } from '@/features/auction/components/shared/AuctionAudioControl';
import { AuctionLeaveControl } from '@/features/auction/components/shared/AuctionLeaveControl';
import { KickoffCountdownOverlay } from '@/features/possession/components/KickoffCountdownOverlay';
import { MatchHudAvatar } from '@/features/possession/components/MatchHudPrimitives';
import { ShowdownScreen } from '@/components/ShowdownScreen';
import { ResultOffer } from '@/features/store/coins/ResultOffer';
import { SaveForShirt, WithoutShirt } from '@/features/store/shirts/SaveForShirt';
import { RankResultPanel } from '@/features/online-kit/RankResultPanel';
import { useRankResult } from '@/features/online-kit/useRankResult';
import { HideRankProvider } from '@/contexts/HideRankContext';
import { GridShowdown } from './GridShowdown';
import { cn } from '@/lib/utils';
import {
  trackFootballGridEngagementEnded,
  trackFootballGridPlayStarted,
  trackFootballGridViewed,
} from '@/features/mini-games/footballGrid.analytics';
import { MiniGameShell } from '@/features/mini-games/components/MiniGameShell';
import { useRealtimeConnectionHealth } from '@/lib/realtime/connection-health';
import { AddOpponentFriendButton } from '@/features/game/results/AddOpponentFriendButton';
import { AnimatedCounter } from '@/features/game/results/AnimatedCounter';
import { CoinRewardChip, RewardChip } from '@/features/game/results/RankedProgressionPanel';
import { CriterionAsset } from './components/CriterionAsset';
import { criterionPresentation } from './criterionPresentation';
import { BOTH_CLUES_EXPLANATION, ONCE_PER_BOARD_EXPLANATION, criterionExplanation } from './criterionExplanation';
import { challengeOpen, useRealtimeFootballGrid } from './realtime/useRealtimeFootballGrid';
import type { Locale } from '@/lib/i18n/messages';
import { secondsShort } from '@/lib/i18n/secondsShort';
import { criterionLabel as localizedCriterionLabel } from './criterionLabel';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { claimedPlayerName, localizedPlayerName } from '@/lib/football-grid/playerName';
import { ALREADY_USED_NAME } from './stage/gridStage.copy';
import { labelColon } from "@/lib/i18n/typography";

export const FOOTBALL_GRID_COPY = {
  en: {
    title: 'Football Tic Tac Toe',
    opponentThinking: 'Opponent is thinking…',
    searching: 'Finding your opponent',
    searchingBody: 'Looking for a player…',
    cancel: 'Cancel search',
    cancelPick: 'Cancel',
    matching: 'Building the board…',
    ready: 'Opponent found',
    loading: 'Loading match',
    getReady: 'Get ready',
    yourTurn: 'Your move',
    theirTurn: "Opponent's move",
    pickCell: 'Pick an empty square, then name a footballer who matches both clues.',
    answerPlaceholder: 'Type a footballer…',
    submit: 'Submit',
    submitShort: 'Submit',
    correct: 'Square claimed!',
    wrong: 'That answer does not match both clues.',
    ambiguous: 'Be more specific — add the full name.',
    alreadyUsed: 'That footballer has already been used.',
    paused: 'Match paused',
    pausedBody: 'Waiting for the connection to recover. Your turn time is protected.',
    opponentDisconnected: 'Opponent disconnected',
    opponentDisconnectedBody: 'If they do not return before the timer runs out, you win the match.',
    selfDisconnected: 'Connection lost',
    selfDisconnectedBody: 'Reconnecting… get back before the timer runs out or the match is forfeited.',
    reconnectingStrip: 'Reconnecting…',
    reconnectWindow: 'Time left to reconnect',
    interrupted: 'Match temporarily interrupted',
    interruptedBody: 'The match is safely paused while we restore the game service.',
    report: 'Report missing answer',
    reported: 'Reported — thank you',
    quit: 'Leave match',
    resultWin: 'You own the grid',
    resultLoss: 'Opponent takes it',
    resultDraw: 'Grid locked',
    noteOpponentLeft: 'Opponent left the match',
    noteYouLeft: 'You left the match',
    noteOpponentDisconnected: 'Opponent lost connection',
    noteYouDisconnected: 'Connection was lost',
    noteOpponentIdle: 'Opponent missed 3 turns in a row — series forfeited',
    noteYouIdle: 'You missed 3 turns in a row — the series was forfeited',
    noteOpponentNoShow: 'Opponent never joined',
    noteYouNoShow: 'You did not join in time',
    noteBothDisconnected: 'Both players disconnected',
    noteNoShow: 'The match did not start in time',
    turnPillYou: 'Your turn',
    turnPillOpponent: "Opponent's turn",
    skip: 'Skip',
    requestDraw: 'Request draw',
    drawRequested: 'Draw requested…',
    drawLocked: 'Declined — try again in a few turns',
    drawOfferTitle: 'Opponent offers a draw',
    drawOfferBody: 'Accept to end this game as a draw and move to the next board.',
    acceptDraw: 'Accept',
    declineDraw: 'Decline',
    drawDeclinedNote: 'Draw declined',
    gameOf: 'Game {n} of {m}',
    seriesLead: 'You lead',
    seriesTrail: 'Opponent leads',
    seriesLevel: 'All square',
    nextGameSoon: 'Next board coming up…',
    gameWon: 'You take game {n}',
    gameLost: 'Opponent takes game {n}',
    gameDrawn: 'Game {n} drawn',
    noteBoardDead: 'No line left for either player',
    noteDrawAgreed: 'Draw agreed',
    seriesWin: 'You take the series',
    seriesLoss: 'Opponent takes the series',
    seriesDraw: 'Series drawn',
    tapCellHint: 'Tap a cell, then name a footballer who fits both',
    rematch: 'Rematch',
    waitingRematch: 'Waiting for opponent…',
    rematchAccepted: 'Rematch accepted',
    declineRematch: 'Decline rematch',
    newOpponent: 'Find new opponent',
    backToPlay: 'Back to home',
    you: 'You',
    opponent: 'Opponent',
    claimed: 'Claimed',
    sampleAnswers: 'Other valid answers',
    sampleAnswersBody: 'Different examples for each intersection',
    xp: 'XP earned',
    coins: 'Coins earned',
    signIn: 'Sign in to play online',
    signInBody: 'Football Tic Tac Toe is a live 1v1 mode. Sign in to match with another player or a smart opponent.',
    goSignIn: 'Go to sign in',
    unavailable: 'Football Tic Tac Toe is temporarily unavailable',
    unavailableBody: 'We could not start matchmaking right now. Your account and progress are safe.',
    rulesTitle: 'How answers count',
    famClub: 'Club',
    famCountry: 'Country',
    famLeague: 'League',
    famManager: 'Manager',
    famTeammate: 'Teammate',
    famTrophy: 'Trophy',
    famWildcard: 'Special',
    retry: 'Try again',
  },
  ka: {
    title: 'იქს ნული',
    opponentThinking: 'მეტოქე ფიქრობს…',
    searching: 'ვეძებთ მეტოქეს',
    searchingBody: 'ვეძებთ მოთამაშეს…',
    cancel: 'ძიების გაუქმება',
    cancelPick: 'გაუქმება',
    matching: 'ვქმნით დაფას…',
    ready: 'მეტოქე ნაპოვნია',
    loading: 'მატჩი იტვირთება',
    getReady: 'მოემზადე',
    yourTurn: 'შენი სვლაა',
    theirTurn: 'მეტოქის სვლაა',
    pickCell: 'აირჩიე ცარიელი უჯრა და ჩაწერე ფეხბურთელი, რომელიც ორივე პირობას აკმაყოფილებს.',
    answerPlaceholder: 'ჩაწერე ფეხბურთელი…',
    submit: 'დადასტურება',
    submitShort: 'დასტ.',
    correct: 'უჯრა შენია!',
    wrong: 'პასუხი ორივე პირობას არ აკმაყოფილებს.',
    ambiguous: 'დააზუსტე — ჩაწერე სრული სახელი.',
    alreadyUsed: 'ეს ფეხბურთელი უკვე გამოყენებულია.',
    paused: 'მატჩი შეჩერებულია',
    pausedBody: 'კავშირის აღდგენას ველოდებით. სვლის დრო დაცულია.',
    opponentDisconnected: 'მეტოქე გაითიშა',
    opponentDisconnectedBody: 'თუ დროის ამოწურვამდე არ დაბრუნდა, მატჩს შენ მოიგებ.',
    selfDisconnected: 'კავშირი გაწყდა',
    selfDisconnectedBody: 'ვუკავშირდებით… დაბრუნდი დროის ამოწურვამდე, თორემ მატჩი ჩაგეთვლება.',
    reconnectingStrip: 'ვუკავშირდებით…',
    reconnectWindow: 'დარჩენილი დრო',
    interrupted: 'მატჩი დროებით შეჩერდა',
    interruptedBody: 'თამაშის აღდგენამდე მატჩი უსაფრთხოდ არის დაპაუზებული.',
    report: 'დაკარგული პასუხის შეტყობინება',
    reported: 'შეტყობინება მიღებულია',
    quit: 'მატჩიდან გასვლა',
    resultWin: 'ბადე შენია',
    resultLoss: 'მეტოქემ მოიგო',
    resultDraw: 'ფრე',
    noteOpponentLeft: 'მეტოქემ დატოვა მატჩი',
    noteYouLeft: 'მატჩი დატოვე',
    noteOpponentDisconnected: 'მეტოქეს კავშირი გაუწყდა',
    noteYouDisconnected: 'კავშირი გაწყდა',
    noteOpponentIdle: 'მეტოქემ ზედიზედ 3 სვლა გამოტოვა — სერია ჩათვლით მოიგე',
    noteYouIdle: 'ზედიზედ 3 სვლა გამოტოვე — სერია ჩათვლით წაგებულია',
    noteOpponentNoShow: 'მეტოქე არ შემოვიდა',
    noteYouNoShow: 'დროულად ვერ შემოხვედი',
    noteBothDisconnected: 'ორივე მოთამაშე გაითიშა',
    noteNoShow: 'მატჩი დროულად ვერ დაიწყო',
    turnPillYou: 'შენი სვლა',
    turnPillOpponent: 'მეტოქის სვლა',
    skip: 'გამოტოვება',
    requestDraw: 'ფრეს შეთავაზება',
    drawRequested: 'ფრე შეთავაზებულია…',
    drawLocked: 'უარყოფილია — სცადე რამდენიმე სვლის შემდეგ',
    drawOfferTitle: 'მეტოქე ფრეს გთავაზობს',
    drawOfferBody: 'დათანხმდი, რომ ეს თამაში ფრედ დასრულდეს და შემდეგ დაფაზე გადახვიდეთ.',
    acceptDraw: 'დათანხმება',
    declineDraw: 'უარყოფა',
    drawDeclinedNote: 'ფრე უარყოფილია',
    gameOf: 'თამაში {n} / {m}',
    seriesLead: 'შენ ლიდერობ',
    seriesTrail: 'მეტოქე ლიდერობს',
    seriesLevel: 'თანაბარია',
    nextGameSoon: 'შემდეგი დაფა მალე…',
    gameWon: 'შენ მოიგე მე-{n} თამაში',
    gameLost: 'მეტოქემ მოიგო მე-{n} თამაში',
    gameDrawn: 'მე-{n} თამაში ფრედ დასრულდა',
    noteBoardDead: 'ხაზი ვერცერთს აღარ გამოსდის',
    noteDrawAgreed: 'ფრეზე შეთანხმდით',
    seriesWin: 'სერია შენია',
    seriesLoss: 'სერია მეტოქემ წაიღო',
    seriesDraw: 'სერია ფრედ დასრულდა',
    tapCellHint: 'აირჩიე უჯრა და დაასახელე ფეხბურთელი, რომელიც ორივეს შეესაბამება',
    rematch: 'რევანში',
    waitingRematch: 'ველოდებით მეტოქეს…',
    rematchAccepted: 'რევანში მიღებულია',
    declineRematch: 'რევანშზე უარი',
    newOpponent: 'ახალი მეტოქე',
    backToPlay: 'მთავარზე დაბრუნება',
    you: 'შენ',
    opponent: 'მეტოქე',
    claimed: 'დაკავებულია',
    sampleAnswers: 'სხვა სწორი პასუხები',
    sampleAnswersBody: 'განსხვავებული მაგალითები თითოეული უჯრისთვის',
    xp: 'მიღებული XP',
    coins: 'მიღებული მონეტები',
    signIn: 'ონლაინ სათამაშოდ შედი ანგარიშზე',
    signInBody: 'იქს ნული არის 1v1 ონლაინ რეჟიმი. შედი ანგარიშზე და ითამაშე ონლაინ.',
    goSignIn: 'შესვლა',
    unavailable: 'იქს ნული დროებით მიუწვდომელია',
    unavailableBody: 'მატჩის ძიება ახლა ვერ დავიწყეთ. შენი ანგარიში და პროგრესი უსაფრთხოდაა.',
    rulesTitle: 'როგორ ითვლება პასუხები',
    famClub: 'კლუბი',
    famCountry: 'ქვეყანა',
    famLeague: 'ლიგა',
    famManager: 'მწვრთნელი',
    famTeammate: 'თანაგუნდელი',
    famTrophy: 'ტიტული',
    famWildcard: 'სპეციალური',
    retry: 'თავიდან ცდა',
  },
  es: {
    title: 'Tic Tac Toe futbolero',
    opponentThinking: 'El oponente está pensando…',
    searching: 'Buscando a tu oponente',
    searchingBody: 'Buscando un jugador…',
    cancel: 'Cancelar búsqueda',
    cancelPick: 'Cancelar',
    matching: 'Creando el tablero…',
    ready: 'Oponente encontrado',
    loading: 'Cargando partido',
    getReady: 'Prepárate',
    yourTurn: 'Tu turno',
    theirTurn: 'Turno del oponente',
    pickCell: 'Elige una casilla vacía y nombra a un futbolista que coincida con ambas pistas.',
    answerPlaceholder: 'Escribe un futbolista…',
    submit: 'Enviar',
    submitShort: 'Enviar',
    correct: '¡Casilla reclamada!',
    wrong: 'Esa respuesta no coincide con ambas pistas.',
    ambiguous: 'Sé más específico — añade el nombre completo.',
    alreadyUsed: 'Ese futbolista ya se ha usado.',
    paused: 'Partido pausado',
    pausedBody: 'Esperando a que se recupere la conexión. Tu tiempo de turno está protegido.',
    reconnectWindow: 'Tiempo para reconectar',
    interrupted: 'Partido temporalmente interrumpido',
    interruptedBody: 'El partido está pausado de forma segura mientras restauramos el servicio.',
    report: 'Informar de una respuesta no reconocida',
    reported: 'Informe enviado — gracias',
    quit: 'Abandonar partido',
    resultWin: 'Controlas el tablero',
    resultLoss: 'El oponente gana',
    resultDraw: 'Tablero bloqueado',
    rematch: 'Revancha',
    waitingRematch: 'Esperando al oponente…',
    rematchAccepted: 'Revancha aceptada',
    declineRematch: 'Rechazar revancha',
    newOpponent: 'Buscar nuevo oponente',
    backToPlay: 'Volver al inicio',
    you: 'Tú',
    opponent: 'Oponente',
    claimed: 'Reclamado',
    sampleAnswers: 'Otras respuestas válidas',
    sampleAnswersBody: 'Diferentes ejemplos para cada intersección',
    xp: 'XP ganados',
    coins: 'Monedas ganadas',
    signIn: 'Inicia sesión para jugar online',
    signInBody: 'Tic Tac Toe futbolero es un modo 1 contra 1 en vivo. Inicia sesión para enfrentarte a otro jugador o a un oponente inteligente.',
    goSignIn: 'Ir a iniciar sesión',
    unavailable: 'Tic Tac Toe futbolero no está disponible temporalmente',
    unavailableBody: 'No hemos podido iniciar la búsqueda de oponentes. Tu cuenta y tu progreso están seguros.',
    rulesTitle: 'Cómo cuentan las respuestas',
    famClub: 'Club',
    famCountry: 'País',
    famLeague: 'Liga',
    famManager: 'Entrenador',
    famTeammate: 'Compañero',
    famTrophy: 'Título',
    famWildcard: 'Especial',
    retry: 'Intentar de nuevo',
    noteOpponentLeft: 'El rival abandonó el partido',
    noteYouLeft: 'Abandonaste el partido',
    noteOpponentDisconnected: 'El rival perdió la conexión',
    noteYouDisconnected: 'Se perdió la conexión',
    noteOpponentIdle: 'El rival no jugó 3 turnos seguidos — serie ganada por abandono',
    noteYouIdle: 'No jugaste 3 turnos seguidos — la serie se perdió por abandono',
    noteOpponentNoShow: 'El rival nunca se unió',
    noteYouNoShow: 'No te uniste a tiempo',
    noteBothDisconnected: 'Ambos jugadores se desconectaron',
    noteNoShow: 'El partido no empezó a tiempo',
    turnPillYou: 'Tu turno',
    turnPillOpponent: 'Turno del rival',
    skip: 'Saltar',
    requestDraw: 'Pedir tablas',
    drawRequested: 'Tablas pedidas…',
    drawLocked: 'Rechazadas — inténtalo en unas jugadas',
    drawOfferTitle: 'El rival ofrece tablas',
    drawOfferBody: 'Acepta para terminar esta partida en tablas y pasar al siguiente tablero.',
    acceptDraw: 'Aceptar',
    declineDraw: 'Rechazar',
    drawDeclinedNote: 'Tablas rechazadas',
    gameOf: 'Partida {n} de {m}',
    seriesLead: 'Vas ganando',
    seriesTrail: 'El rival va ganando',
    seriesLevel: 'Empate',
    nextGameSoon: 'Siguiente tablero en breve…',
    gameWon: 'Ganas la partida {n}',
    gameLost: 'El rival gana la partida {n}',
    gameDrawn: 'Partida {n} en tablas',
    noteBoardDead: 'Ningún jugador puede completar una línea',
    noteDrawAgreed: 'Tablas acordadas',
    seriesWin: 'Te llevas la serie',
    seriesLoss: 'El rival se lleva la serie',
    seriesDraw: 'Serie empatada',
    tapCellHint: 'Toca una casilla y nombra a un futbolista que encaje en ambas',
    opponentDisconnected: 'Rival desconectado',
    opponentDisconnectedBody: 'Si no vuelve antes de que acabe el tiempo, ganas el partido.',
    selfDisconnected: 'Conexión perdida',
    selfDisconnectedBody: 'Reconectando… vuelve antes de que acabe el tiempo o perderás el partido.',
    reconnectingStrip: 'Reconectando…',
  },
  tr: {
    title: 'Futbol XOX',
    opponentThinking: 'Rakip düşünüyor…',
    searching: 'Rakibin aranıyor',
    searchingBody: 'Bir oyuncu aranıyor…',
    cancel: 'Aramayı iptal et',
    cancelPick: 'İptal',
    matching: 'Tahta hazırlanıyor…',
    ready: 'Rakip bulundu',
    loading: 'Maç yükleniyor',
    getReady: 'Hazır ol',
    yourTurn: 'Senin hamlen',
    theirTurn: 'Rakibin hamlesi',
    pickCell: 'Boş bir kare seç, sonra iki ipucuna da uyan bir futbolcu söyle.',
    answerPlaceholder: 'Bir futbolcu yaz…',
    submit: 'Gönder',
    submitShort: 'Gönder',
    correct: 'Kare alındı!',
    wrong: 'Bu cevap iki ipucuna da uymuyor.',
    ambiguous: 'Daha net ol — tam adını ekle.',
    alreadyUsed: 'Bu futbolcu zaten kullanıldı.',
    paused: 'Maç duraklatıldı',
    pausedBody: 'Bağlantının düzelmesi bekleniyor. Hamle süren korunuyor.',
    opponentDisconnected: 'Rakibin bağlantısı koptu',
    opponentDisconnectedBody: 'Süre dolmadan geri dönmezse maçı sen kazanırsın.',
    selfDisconnected: 'Bağlantı koptu',
    selfDisconnectedBody: 'Yeniden bağlanılıyor… süre dolmadan geri dön, yoksa maç hükmen kaybedilir.',
    reconnectingStrip: 'Yeniden bağlanılıyor…',
    reconnectWindow: 'Yeniden bağlanmak için kalan süre',
    interrupted: 'Maç geçici olarak kesildi',
    interruptedBody: 'Oyun hizmetini geri getirirken maç güvenli şekilde duraklatıldı.',
    report: 'Eksik cevabı bildir',
    reported: 'Bildirildi — teşekkürler',
    quit: 'Maçtan ayrıl',
    resultWin: 'Izgara senin',
    resultLoss: 'Rakip aldı',
    resultDraw: 'Izgara kilitlendi',
    noteOpponentLeft: 'Rakip maçtan ayrıldı',
    noteYouLeft: 'Maçtan ayrıldın',
    noteOpponentDisconnected: 'Rakibin bağlantısı koptu',
    noteYouDisconnected: 'Bağlantı koptu',
    noteOpponentIdle: 'Rakip üst üste 3 hamleyi kaçırdı — seri hükmen bitti',
    noteYouIdle: 'Üst üste 3 hamleyi kaçırdın — seri hükmen kaybedildi',
    noteOpponentNoShow: 'Rakip hiç katılmadı',
    noteYouNoShow: 'Zamanında katılmadın',
    noteBothDisconnected: 'İki oyuncunun da bağlantısı koptu',
    noteNoShow: 'Maç zamanında başlamadı',
    turnPillYou: 'Sıra sende',
    turnPillOpponent: 'Sıra rakipte',
    skip: 'Geç',
    requestDraw: 'Beraberlik teklif et',
    drawRequested: 'Beraberlik teklif edildi…',
    drawLocked: 'Reddedildi — birkaç hamle sonra tekrar dene',
    drawOfferTitle: 'Rakip beraberlik teklif ediyor',
    drawOfferBody: 'Bu oyunu berabere bitirip sonraki tahtaya geçmek için kabul et.',
    acceptDraw: 'Kabul et',
    declineDraw: 'Reddet',
    drawDeclinedNote: 'Beraberlik reddedildi',
    gameOf: 'Oyun {n} / {m}',
    seriesLead: 'Öndesin',
    seriesTrail: 'Rakip önde',
    seriesLevel: 'Eşitlik',
    nextGameSoon: 'Sonraki tahta geliyor…',
    gameWon: '{n}. oyunu aldın',
    gameLost: '{n}. oyunu rakip aldı',
    gameDrawn: '{n}. oyun berabere',
    noteBoardDead: 'İki oyuncu için de sıra kalmadı',
    noteDrawAgreed: 'Beraberlik kabul edildi',
    seriesWin: 'Seriyi aldın',
    seriesLoss: 'Seriyi rakip aldı',
    seriesDraw: 'Seri berabere',
    tapCellHint: 'Bir hücreye dokun, sonra ikisine de uyan bir futbolcu söyle',
    rematch: 'Rövanş',
    waitingRematch: 'Rakip bekleniyor…',
    rematchAccepted: 'Rövanş kabul edildi',
    declineRematch: 'Rövanşı reddet',
    newOpponent: 'Yeni rakip bul',
    backToPlay: 'Ana sayfaya dön',
    you: 'Sen',
    opponent: 'Rakip',
    claimed: 'Alındı',
    sampleAnswers: 'Diğer geçerli cevaplar',
    sampleAnswersBody: 'Her kesişim için farklı örnekler',
    xp: 'Kazanılan XP',
    coins: 'Kazanılan jeton',
    signIn: 'Online oynamak için giriş yap',
    signInBody: 'Futbol XOX canlı bir 1v1 modudur. Başka bir oyuncuyla ya da akıllı bir rakiple eşleşmek için giriş yap.',
    goSignIn: 'Girişe git',
    unavailable: 'Futbol XOX geçici olarak kullanılamıyor',
    unavailableBody: 'Şu anda eşleştirmeyi başlatamadık. Hesabın ve ilerlemen güvende.',
    rulesTitle: 'Cevaplar nasıl sayılır',
    famClub: 'Kulüp',
    famCountry: 'Ülke',
    famLeague: 'Lig',
    famManager: 'Teknik direktör',
    famTeammate: 'Takım arkadaşı',
    famTrophy: 'Kupa',
    famWildcard: 'Özel',
    retry: 'Tekrar dene',
  },
  ru: {
    title: 'Футбольные крестики-нолики',
    opponentThinking: 'Соперник думает…',
    searching: 'Ищем тебе соперника',
    searchingBody: 'Ищем игрока…',
    cancel: 'Отменить поиск',
    cancelPick: 'Отмена',
    matching: 'Готовим поле…',
    ready: 'Соперник найден',
    loading: 'Загружаем матч',
    getReady: 'Приготовься',
    yourTurn: 'Твой ход',
    theirTurn: "Ход соперника",
    pickCell: 'Выбери пустую клетку и назови футболиста, который подходит под обе подсказки.',
    answerPlaceholder: 'Введи имя футболиста…',
    submit: 'Ответить',
    submitShort: 'Ответить',
    correct: 'Клетка твоя!',
    wrong: 'Этот ответ не подходит под обе подсказки.',
    ambiguous: 'Уточни ответ — напиши полное имя.',
    alreadyUsed: 'Этого футболиста уже называли.',
    paused: 'Матч на паузе',
    pausedBody: 'Ждём восстановления соединения. Время твоего хода сохранится.',
    opponentDisconnected: 'Соперник отключился',
    opponentDisconnectedBody: 'Если он не вернётся до конца таймера, ты выиграешь матч.',
    selfDisconnected: 'Нет соединения',
    selfDisconnectedBody: 'Подключаемся снова… вернись до конца таймера, иначе матч будет проигран.',
    reconnectingStrip: 'Подключаемся снова…',
    reconnectWindow: 'Осталось на переподключение',
    interrupted: 'Матч временно прерван',
    interruptedBody: 'Матч на паузе, пока мы восстанавливаем игровой сервис.',
    report: 'Сообщить об отсутствующем ответе',
    reported: 'Сообщение отправлено — спасибо',
    quit: 'Покинуть матч',
    resultWin: 'Поле за тобой',
    resultLoss: 'Победа за соперником',
    resultDraw: 'Ничья на поле',
    noteOpponentLeft: 'Соперник покинул матч',
    noteYouLeft: 'Ты покинул матч',
    noteOpponentDisconnected: 'Соперник потерял связь',
    noteYouDisconnected: 'Связь прервалась',
    noteOpponentIdle: 'Соперник пропустил 3 хода подряд — серия завершена техническим поражением',
    noteYouIdle: 'Ты пропустил 3 хода подряд — серия завершена техническим поражением',
    noteOpponentNoShow: 'Соперник так и не подключился',
    noteYouNoShow: 'Ты не подключился вовремя',
    noteBothDisconnected: 'Оба игрока отключились',
    noteNoShow: 'Матч не начался вовремя',
    turnPillYou: 'Твой ход',
    turnPillOpponent: 'Ход соперника',
    skip: 'Пропустить',
    requestDraw: 'Предложить ничью',
    drawRequested: 'Ничья предложена…',
    drawLocked: 'Отказано — попробуй снова через несколько ходов',
    drawOfferTitle: 'Соперник предлагает ничью',
    drawOfferBody: 'Согласись, чтобы завершить эту игру вничью и перейти к следующему полю.',
    acceptDraw: 'Согласиться',
    declineDraw: 'Отказаться',
    drawDeclinedNote: 'Ничья отклонена',
    gameOf: 'Игра {n} из {m}',
    seriesLead: 'Ты впереди',
    seriesTrail: 'Соперник впереди',
    seriesLevel: 'Счёт равный',
    nextGameSoon: 'Скоро начнётся следующая игра…',
    gameWon: 'Ты выиграл игру {n}',
    gameLost: 'Соперник выиграл игру {n}',
    gameDrawn: 'Игра {n} завершилась вничью',
    noteBoardDead: 'Ни у кого не осталось возможности собрать линию',
    noteDrawAgreed: 'Ничья согласована',
    seriesWin: 'Ты выиграл серию',
    seriesLoss: 'Соперник выиграл серию',
    seriesDraw: 'Серия завершилась вничью',
    tapCellHint: 'Нажми на клетку и назови футболиста, который подходит под обе подсказки',
    rematch: 'Реванш',
    waitingRematch: 'Ждём соперника…',
    rematchAccepted: 'Реванш принят',
    declineRematch: 'Отказаться от реванша',
    newOpponent: 'Найти нового соперника',
    backToPlay: 'На главную',
    you: 'Ты',
    opponent: 'Соперник',
    claimed: 'Занята',
    sampleAnswers: 'Другие подходящие ответы',
    sampleAnswersBody: 'Примеры для каждого пересечения',
    xp: 'Получено XP',
    coins: 'Получено монет',
    signIn: 'Войди, чтобы играть онлайн',
    signInBody: 'Футбольные крестики-нолики — это режим 1 на 1 в реальном времени. Войди, чтобы сыграть с другим игроком или умным соперником.',
    goSignIn: 'Перейти ко входу',
    unavailable: 'Футбольные крестики-нолики временно недоступны',
    unavailableBody: 'Сейчас не удалось найти соперника. Твой аккаунт и прогресс в безопасности.',
    rulesTitle: 'Как засчитываются ответы',
    famClub: 'Клуб',
    famCountry: 'Страна',
    famLeague: 'Лига',
    famManager: 'Тренер',
    famTeammate: 'Одноклубник',
    famTrophy: 'Трофей',
    famWildcard: 'Особое',
    retry: 'Попробовать снова',
  },
  pt: {
    title: 'Jogo da Velha do Futebol',
    opponentThinking: 'O adversário está pensando…',
    searching: 'Procurando um adversário',
    searchingBody: 'Procurando um jogador…',
    cancel: 'Cancelar busca',
    cancelPick: 'Cancelar',
    matching: 'Montando o tabuleiro…',
    ready: 'Adversário encontrado',
    loading: 'Carregando partida',
    getReady: 'Prepare-se',
    yourTurn: 'Sua vez',
    theirTurn: 'Vez do adversário',
    pickCell: 'Escolha uma casa vazia e diga o nome de um jogador de futebol que corresponda às duas dicas.',
    answerPlaceholder: 'Digite o nome de um jogador…',
    submit: 'Enviar',
    submitShort: 'Enviar',
    correct: 'Casa marcada!',
    wrong: 'Essa resposta não corresponde às duas dicas.',
    ambiguous: 'Seja mais específico — escreva o nome completo.',
    alreadyUsed: 'Esse jogador já foi usado.',
    paused: 'Partida pausada',
    pausedBody: 'Aguardando a conexão voltar. Seu tempo de jogada está protegido.',
    opponentDisconnected: 'Adversário desconectado',
    opponentDisconnectedBody: 'Se ele não voltar antes do tempo acabar, você vence a partida.',
    selfDisconnected: 'Conexão perdida',
    selfDisconnectedBody: 'Reconectando… volte antes do tempo acabar ou você perderá a partida.',
    reconnectingStrip: 'Reconectando…',
    reconnectWindow: 'Tempo restante para reconectar',
    interrupted: 'Partida interrompida temporariamente',
    interruptedBody: 'A partida está pausada enquanto restauramos o serviço do jogo.',
    report: 'Informar resposta ausente',
    reported: 'Resposta informada — obrigado!',
    quit: 'Sair da partida',
    resultWin: 'Você venceu no tabuleiro',
    resultLoss: 'O adversário venceu',
    resultDraw: 'Tabuleiro empatado',
    noteOpponentLeft: 'O adversário saiu da partida',
    noteYouLeft: 'Você saiu da partida',
    noteOpponentDisconnected: 'O adversário perdeu a conexão',
    noteYouDisconnected: 'A conexão foi perdida',
    noteOpponentIdle: 'O adversário perdeu 3 jogadas seguidas — série encerrada por W.O.',
    noteYouIdle: 'Você perdeu 3 jogadas seguidas — a série foi encerrada por W.O.',
    noteOpponentNoShow: 'O adversário não entrou na partida',
    noteYouNoShow: 'Você não entrou a tempo',
    noteBothDisconnected: 'Os dois jogadores perderam a conexão',
    noteNoShow: 'A partida não começou a tempo',
    turnPillYou: 'Sua vez',
    turnPillOpponent: 'Vez do adversário',
    skip: 'Pular',
    requestDraw: 'Pedir empate',
    drawRequested: 'Empate solicitado…',
    drawLocked: 'Recusado — tente de novo após algumas jogadas',
    drawOfferTitle: 'O adversário propôs empate',
    drawOfferBody: 'Aceite para encerrar esta partida empatada e ir para o próximo tabuleiro.',
    acceptDraw: 'Aceitar',
    declineDraw: 'Recusar',
    drawDeclinedNote: 'Empate recusado',
    gameOf: 'Partida {n} de {m}',
    seriesLead: 'Você está na frente',
    seriesTrail: 'O adversário está na frente',
    seriesLevel: 'Tudo empatado',
    nextGameSoon: 'Próximo tabuleiro em breve…',
    gameWon: 'Você venceu a partida {n}',
    gameLost: 'O adversário venceu a partida {n}',
    gameDrawn: 'Partida {n} empatada',
    noteBoardDead: 'Nenhum jogador pode mais completar uma linha',
    noteDrawAgreed: 'Empate acordado',
    seriesWin: 'Você venceu a série',
    seriesLoss: 'O adversário venceu a série',
    seriesDraw: 'Série empatada',
    tapCellHint: 'Toque em uma casa e diga o nome de um jogador de futebol que se encaixe nas duas dicas',
    rematch: 'Revanche',
    waitingRematch: 'Aguardando o adversário…',
    rematchAccepted: 'Revanche aceita',
    declineRematch: 'Recusar revanche',
    newOpponent: 'Encontrar novo adversário',
    backToPlay: 'Voltar ao início',
    you: 'Você',
    opponent: 'Adversário',
    claimed: 'Marcada',
    sampleAnswers: 'Outras respostas válidas',
    sampleAnswersBody: 'Exemplos diferentes para cada interseção',
    xp: 'XP ganho',
    coins: 'Moedas recebidas',
    signIn: 'Entre para jogar online',
    signInBody: 'Jogo da Velha do Futebol é um modo ao vivo 1 contra 1. Entre para jogar contra outra pessoa ou um adversário inteligente.',
    goSignIn: 'Ir para o login',
    unavailable: 'Jogo da Velha do Futebol está temporariamente indisponível',
    unavailableBody: 'Não foi possível iniciar a busca por adversários agora. Sua conta e seu progresso estão seguros.',
    rulesTitle: 'Como as respostas são contabilizadas',
    famClub: 'Clube',
    famCountry: 'País',
    famLeague: 'Liga',
    famManager: 'Técnico',
    famTeammate: 'Companheiro de time',
    famTrophy: 'Troféu',
    famWildcard: 'Especial',
    retry: 'Tente novamente',
  },
  de: {
    title: 'Fußball Tic Tac Toe',
    opponentThinking: 'Der Gegner denkt nach…',
    searching: 'Gegner wird gesucht',
    searchingBody: 'Spieler wird gesucht…',
    cancel: 'Suche abbrechen',
    cancelPick: 'Abbrechen',
    matching: 'Spielfeld wird erstellt…',
    ready: 'Gegner gefunden',
    loading: 'Match wird geladen',
    getReady: 'Mach dich bereit',
    yourTurn: 'Du bist dran',
    theirTurn: 'Gegner ist dran',
    pickCell: 'Wähle ein leeres Feld und nenne einen Fußballer, der zu beiden Hinweisen passt.',
    answerPlaceholder: 'Fußballer eingeben…',
    submit: 'Senden',
    submitShort: 'Senden',
    correct: 'Feld gesichert!',
    wrong: 'Die Antwort passt nicht zu beiden Hinweisen.',
    ambiguous: 'Sei genauer — nenne den vollständigen Namen.',
    alreadyUsed: 'Dieser Fußballer wurde schon genannt.',
    paused: 'Match pausiert',
    pausedBody: 'Warte auf die Verbindung. Deine Zugzeit bleibt erhalten.',
    opponentDisconnected: 'Gegner getrennt',
    opponentDisconnectedBody: 'Wenn der Gegner nicht vor Ablauf des Timers zurückkehrt, gewinnst du das Match.',
    selfDisconnected: 'Verbindung verloren',
    selfDisconnectedBody: 'Verbindung wird wiederhergestellt… Kehre vor Ablauf des Timers zurück, sonst verlierst du das Match.',
    reconnectingStrip: 'Verbindung wird hergestellt…',
    reconnectWindow: 'Restzeit zum Verbinden',
    interrupted: 'Match kurz unterbrochen',
    interruptedBody: 'Das Match ist pausiert, während wir den Spieledienst wiederherstellen.',
    report: 'Fehlende Antwort melden',
    reported: 'Gemeldet — danke',
    quit: 'Match verlassen',
    resultWin: 'Das Feld gehört dir',
    resultLoss: 'Der Gegner gewinnt',
    resultDraw: 'Unentschieden',
    noteOpponentLeft: 'Der Gegner hat das Match verlassen',
    noteYouLeft: 'Du hast das Match verlassen',
    noteOpponentDisconnected: 'Verbindung zum Gegner verloren',
    noteYouDisconnected: 'Verbindung verloren',
    noteOpponentIdle: 'Der Gegner setzte 3 Züge in Folge aus — Serie durch Aufgabe verloren',
    noteYouIdle: 'Du hast 3 Züge in Folge ausgesetzt — Serie durch Aufgabe verloren',
    noteOpponentNoShow: 'Der Gegner ist nicht erschienen',
    noteYouNoShow: 'Du bist nicht rechtzeitig erschienen',
    noteBothDisconnected: 'Beide Spieler wurden getrennt',
    noteNoShow: 'Das Match begann nicht rechtzeitig',
    turnPillYou: 'Du bist dran',
    turnPillOpponent: 'Gegner ist dran',
    skip: 'Überspringen',
    requestDraw: 'Unentschieden anbieten',
    drawRequested: 'Unentschieden angeboten…',
    drawLocked: 'Abgelehnt — versuch es nach einigen Zügen erneut',
    drawOfferTitle: 'Der Gegner bietet ein Unentschieden an',
    drawOfferBody: 'Nimm an, um dieses Spiel unentschieden zu beenden und zum nächsten Feld zu gehen.',
    acceptDraw: 'Annehmen',
    declineDraw: 'Ablehnen',
    drawDeclinedNote: 'Unentschieden abgelehnt',
    gameOf: 'Spiel {n} von {m}',
    seriesLead: 'Du führst',
    seriesTrail: 'Der Gegner führt',
    seriesLevel: 'Gleichstand',
    nextGameSoon: 'Nächstes Feld gleich…',
    gameWon: 'Spiel {n} gewonnen',
    gameLost: 'Der Gegner gewinnt Spiel {n}',
    gameDrawn: 'Spiel {n} endet unentschieden',
    noteBoardDead: 'Keiner kann mehr eine Linie bilden',
    noteDrawAgreed: 'Unentschieden vereinbart',
    seriesWin: 'Du gewinnst die Serie',
    seriesLoss: 'Der Gegner gewinnt die Serie',
    seriesDraw: 'Serie unentschieden',
    tapCellHint: 'Tippe auf ein Feld und nenne einen Fußballer, der zu beiden Hinweisen passt',
    rematch: 'Revanche',
    waitingRematch: 'Warte auf den Gegner…',
    rematchAccepted: 'Revanche angenommen',
    declineRematch: 'Revanche ablehnen',
    newOpponent: 'Neuen Gegner suchen',
    backToPlay: 'Zurück zum Start',
    you: 'Du',
    opponent: 'Gegner',
    claimed: 'Besetzt',
    sampleAnswers: 'Weitere gültige Antworten',
    sampleAnswersBody: 'Verschiedene Beispiele für jede Kombination',
    xp: 'XP erhalten',
    coins: 'Münzen erhalten',
    signIn: 'Melde dich an, um online zu spielen',
    signInBody: 'Fußball Tic Tac Toe ist ein Live-Modus für 1 gegen 1. Melde dich an, um gegen andere Spieler oder einen KI-Gegner zu spielen.',
    goSignIn: 'Zur Anmeldung',
    unavailable: 'Fußball Tic Tac Toe ist vorübergehend nicht verfügbar',
    unavailableBody: 'Die Gegnersuche konnte gerade nicht starten. Dein Konto und dein Fortschritt sind sicher.',
    rulesTitle: 'So zählen Antworten',
    famClub: 'Verein',
    famCountry: 'Land',
    famLeague: 'Liga',
    famManager: 'Trainer',
    famTeammate: 'Mitspieler',
    famTrophy: 'Titel',
    famWildcard: 'Spezial',
    retry: 'Erneut versuchen',
  },
  id: {
    title: "Tic-Tac-Toe Sepak Bola",
    opponentThinking: "Lawan sedang berpikir…",
    searching: "Mencari lawan",
    searchingBody: "Mencari pemain…",
    cancel: "Batalkan pencarian",
    cancelPick: "Batal",
    matching: "Menyiapkan papan…",
    ready: "Lawan ditemukan",
    loading: "Memuat pertandingan",
    getReady: "Bersiaplah",
    yourTurn: "Giliranmu",
    theirTurn: "Giliran lawan",
    pickCell: "Pilih kotak kosong, lalu sebutkan pesepak bola yang cocok dengan kedua petunjuk.",
    answerPlaceholder: "Ketik nama pesepak bola…",
    submit: "Kirim",
    submitShort: "Kirim",
    correct: "Kotak berhasil kamu klaim!",
    wrong: "Jawaban itu tidak cocok dengan kedua petunjuk.",
    ambiguous: "Sebutkan lebih spesifik — tambahkan nama lengkap.",
    alreadyUsed: "Pemain itu sudah dipakai.",
    paused: "Pertandingan dijeda",
    pausedBody: "Menunggu koneksi pulih. Waktu giliranmu tetap aman.",
    opponentDisconnected: "Lawan terputus",
    opponentDisconnectedBody: "Jika mereka tidak kembali sebelum waktu habis, kamu menang.",
    selfDisconnected: "Koneksi terputus",
    selfDisconnectedBody: "Menghubungkan kembali… masuk lagi sebelum waktu habis atau pertandingan dinyatakan kalah.",
    reconnectingStrip: "Menghubungkan ulang…",
    reconnectWindow: "Waktu tersisa untuk terhubung kembali",
    interrupted: "Pertandingan terhenti sementara",
    interruptedBody: "Pertandingan dijeda dengan aman sambil kami memulihkan layanan game.",
    report: "Laporkan jawaban yang belum ada",
    reported: "Dilaporkan — terima kasih",
    quit: "Tinggalkan pertandingan",
    resultWin: "Kamu menguasai papan",
    resultLoss: "Lawan menang",
    resultDraw: "Papan terkunci",
    noteOpponentLeft: "Lawan meninggalkan pertandingan",
    noteYouLeft: "Kamu meninggalkan pertandingan",
    noteOpponentDisconnected: "Koneksi lawan terputus",
    noteYouDisconnected: "Koneksi terputus",
    noteOpponentIdle: "Lawan melewatkan 3 giliran berturut-turut — seri dinyatakan kalah.",
    noteYouIdle: "Kamu melewatkan 3 giliran berturut-turut — seri dinyatakan kalah.",
    noteOpponentNoShow: "Lawan tidak pernah bergabung",
    noteYouNoShow: "Kamu tidak bergabung tepat waktu",
    noteBothDisconnected: "Kedua pemain terputus",
    noteNoShow: "Pertandingan tidak dimulai tepat waktu",
    turnPillYou: "Giliranmu",
    turnPillOpponent: "Giliran lawan",
    skip: "Lewati",
    requestDraw: "Minta hasil imbang",
    drawRequested: "Permintaan hasil imbang…",
    drawLocked: "Ditolak — coba lagi setelah beberapa giliran",
    drawOfferTitle: "Lawan menawarkan hasil imbang",
    drawOfferBody: "Terima untuk mengakhiri pertandingan ini dengan hasil imbang dan lanjut ke papan berikutnya.",
    acceptDraw: "Terima",
    declineDraw: "Tolak",
    drawDeclinedNote: "Hasil imbang ditolak",
    gameOf: "Game {n} dari {m}",
    seriesLead: "Kamu unggul",
    seriesTrail: "Lawan unggul",
    seriesLevel: "Skor imbang",
    nextGameSoon: "Papan berikutnya segera dimulai…",
    gameWon: "Kamu memenangkan game {n}",
    gameLost: "Lawan memenangkan game {n}",
    gameDrawn: "Game {n} berakhir imbang",
    noteBoardDead: "Tak ada jalur menang tersisa untuk kedua pemain",
    noteDrawAgreed: "Sepakat bermain imbang",
    seriesWin: "Kamu memenangkan seri",
    seriesLoss: "Lawan memenangkan seri",
    seriesDraw: "Seri berakhir imbang",
    tapCellHint: "Ketuk kotak, lalu sebutkan pemain yang memenuhi kedua kriteria",
    rematch: "Tanding ulang",
    waitingRematch: "Menunggu lawan…",
    rematchAccepted: "Tanding ulang disetujui",
    declineRematch: "Tolak tanding ulang",
    newOpponent: "Cari lawan baru",
    backToPlay: "Kembali ke beranda",
    you: "Kamu",
    opponent: "Lawan",
    claimed: "Sudah diambil",
    sampleAnswers: "Jawaban valid lainnya",
    sampleAnswersBody: "Contoh berbeda untuk setiap persilangan",
    xp: "XP diperoleh",
    coins: "Koin diperoleh",
    signIn: "Masuk untuk bermain online",
    signInBody: "Tic-Tac-Toe Sepak Bola adalah mode 1 lawan 1 langsung. Masuk untuk bertanding melawan pemain lain atau lawan pintar.",
    goSignIn: "Masuk",
    unavailable: "Tic-Tac-Toe Sepak Bola sedang tidak tersedia",
    unavailableBody: "Kami belum bisa memulai pencarian lawan saat ini. Akun dan progresmu aman.",
    rulesTitle: "Cara jawaban dihitung",
    famClub: "Klub",
    famCountry: "Negara",
    famLeague: "Liga",
    famManager: "Manajer",
    famTeammate: "Rekan setim",
    famTrophy: "Trofi",
    famWildcard: "Khusus",
    retry: "Coba lagi",
  },
  ar: {
    title: "إكس أو كرة القدم",
    opponentThinking: "المنافس يفكر…",
    searching: "جارٍ العثور على منافسك",
    searchingBody: "جارٍ البحث عن لاعب…",
    cancel: "إلغاء البحث",
    cancelPick: "إلغاء",
    matching: "جارٍ إعداد اللوحة…",
    ready: "تم العثور على منافس",
    loading: "جارٍ تحميل المباراة",
    getReady: "استعد",
    yourTurn: "دورك",
    theirTurn: "دور الخصم",
    pickCell: "اختر مربعًا فارغًا، ثم اذكر اسم لاعب كرة قدم تنطبق عليه الدلالتان.",
    answerPlaceholder: "اكتب اسم لاعب كرة قدم…",
    submit: "إرسال",
    submitShort: "إرسال",
    correct: "أصبحت الخانة لك!",
    wrong: "لا تنطبق الإجابة على الدلالتين.",
    ambiguous: "كن أكثر تحديدًا، واكتب الاسم الكامل.",
    alreadyUsed: "سبق استخدام هذا اللاعب.",
    paused: "توقفت المباراة مؤقتًا",
    pausedBody: "بانتظار استعادة الاتصال. وقت دورك محفوظ.",
    opponentDisconnected: "انقطع اتصال الخصم",
    opponentDisconnectedBody: "إذا لم يعد قبل انتهاء الوقت، ستفوز بالمباراة.",
    selfDisconnected: "فُقد الاتصال",
    selfDisconnectedBody: "جارٍ إعادة الاتصال… عُد قبل انتهاء الوقت وإلا ستنسحب من المباراة.",
    reconnectingStrip: "جارٍ إعادة الاتصال…",
    reconnectWindow: "الوقت المتبقي لإعادة الاتصال",
    interrupted: "توقفت المباراة مؤقتًا",
    interruptedBody: "أوقفنا المباراة بأمان مؤقتًا ريثما نعيد خدمة اللعبة.",
    report: "الإبلاغ عن إجابة مفقودة",
    reported: "تم الإبلاغ — شكرًا لك",
    quit: "مغادرة المباراة",
    resultWin: "أحكمت السيطرة على الشبكة",
    resultLoss: "الخصم يحسم الفوز",
    resultDraw: "تعادل على الشبكة",
    noteOpponentLeft: "غادر الخصم المباراة",
    noteYouLeft: "غادرت المباراة",
    noteOpponentDisconnected: "فقد الخصم الاتصال",
    noteYouDisconnected: "فُقد الاتصال",
    noteOpponentIdle: "فوّت الخصم 3 أدوار متتالية — خسر السلسلة بالانسحاب",
    noteYouIdle: "فوّتت 3 أدوار متتالية — خسرت السلسلة بالانسحاب",
    noteOpponentNoShow: "لم ينضم الخصم مطلقًا",
    noteYouNoShow: "لم تنضم في الوقت المحدد",
    noteBothDisconnected: "انقطع اتصال كلا اللاعبين",
    noteNoShow: "لم تبدأ المباراة في الوقت المحدد",
    turnPillYou: "دورك",
    turnPillOpponent: "دور الخصم",
    skip: "تخطَّ",
    requestDraw: "طلب التعادل",
    drawRequested: "جارٍ طلب التعادل…",
    drawLocked: "رُفض الطلب — حاول مجددًا بعد بضعة أدوار",
    drawOfferTitle: "الخصم يعرض التعادل",
    drawOfferBody: "اقبل لإنهاء هذه المباراة بالتعادل والانتقال إلى اللوحة التالية.",
    acceptDraw: "قبول",
    declineDraw: "رفض",
    drawDeclinedNote: "رُفض التعادل",
    gameOf: "المباراة {n} من {m}",
    seriesLead: "أنت متقدم",
    seriesTrail: "الخصم متقدم",
    seriesLevel: "تعادل",
    nextGameSoon: "اللوحة التالية قريبًا…",
    gameWon: "فزت بالمباراة {n}",
    gameLost: "فاز الخصم بالمباراة {n}",
    gameDrawn: "انتهت المباراة {n} بالتعادل",
    noteBoardDead: "لم يعد هناك خط متاح لأي من اللاعبين",
    noteDrawAgreed: "اتُّفق على التعادل",
    seriesWin: "فزت بالسلسلة",
    seriesLoss: "فاز الخصم بالسلسلة",
    seriesDraw: "انتهت السلسلة بالتعادل",
    tapCellHint: "انقر على خانة، ثم اذكر لاعب كرة قدم تنطبق عليه الدلالتان",
    rematch: "إعادة المباراة",
    waitingRematch: "بانتظار الخصم…",
    rematchAccepted: "وافق الخصم على إعادة المباراة",
    declineRematch: "رفض إعادة المباراة",
    newOpponent: "البحث عن خصم جديد",
    backToPlay: "العودة إلى الصفحة الرئيسية",
    you: "أنت",
    opponent: "الخصم",
    claimed: "استحوذ عليها",
    sampleAnswers: "إجابات صحيحة أخرى",
    sampleAnswersBody: "أمثلة مختلفة لكل تقاطع",
    xp: "نقاط الخبرة المكتسبة",
    coins: "العملات المكتسبة",
    signIn: "سجّل الدخول للعب عبر الإنترنت",
    signInBody: "إكس أو كرة القدم نمط مباشر بين لاعبين. سجّل الدخول لمواجهة لاعب آخر أو خصم ذكي.",
    goSignIn: "الانتقال إلى تسجيل الدخول",
    unavailable: "إكس أو كرة القدم غير متاح مؤقتًا",
    unavailableBody: "تعذّر بدء البحث عن خصم الآن. حسابك وتقدمك محفوظان.",
    rulesTitle: "كيف تُحتسب الإجابات",
    famClub: "نادٍ",
    famCountry: "البلد",
    famLeague: "الدوري",
    famManager: "مدرب",
    famTeammate: "زميل في الفريق",
    famTrophy: "بطولة",
    famWildcard: "خاص",
    retry: "حاول مجددًا",
  },
  it: {
    title: "Tris di calcio",
    opponentThinking: "L'avversario sta pensando…",
    searching: "Troviamo un avversario",
    searchingBody: "Cerchiamo un giocatore…",
    cancel: "Annulla la ricerca",
    cancelPick: "Annulla",
    matching: "Preparazione della griglia…",
    ready: "Avversario trovato",
    loading: "Caricamento della partita",
    getReady: "Preparati",
    yourTurn: "Tocca a te",
    theirTurn: "Turno dell'avversario",
    pickCell: "Scegli una casella vuota, poi scrivi il nome di un calciatore che corrisponda a entrambi gli indizi.",
    answerPlaceholder: "Scrivi il nome di un calciatore…",
    submit: "Invia",
    submitShort: "Invia",
    correct: "Casella conquistata!",
    wrong: "La risposta non corrisponde a entrambi gli indizi.",
    ambiguous: "Sii più preciso: aggiungi il nome completo.",
    alreadyUsed: "Questo calciatore è già stato usato.",
    paused: "Partita in pausa",
    pausedBody: "In attesa che la connessione venga ripristinata. Il tempo del tuo turno è al sicuro.",
    opponentDisconnected: "L'avversario si è disconnesso",
    opponentDisconnectedBody: "Se non torna prima che scada il tempo, vinci la partita.",
    selfDisconnected: "Connessione persa",
    selfDisconnectedBody: "Nuovo tentativo di connessione… Torna prima che scada il tempo, altrimenti perdi la partita.",
    reconnectingStrip: "Nuovo tentativo di connessione…",
    reconnectWindow: "Tempo rimasto per riconnetterti",
    interrupted: "Partita temporaneamente interrotta",
    interruptedBody: "La partita è in pausa e al sicuro mentre ripristiniamo il servizio di gioco.",
    report: "Segnala una risposta mancante",
    reported: "Segnalazione inviata — grazie",
    quit: "Abbandona la partita",
    resultWin: "La griglia è tua",
    resultLoss: "La griglia va all'avversario",
    resultDraw: "Griglia in parità",
    noteOpponentLeft: "L'avversario ha abbandonato la partita",
    noteYouLeft: "Hai abbandonato la partita",
    noteOpponentDisconnected: "L'avversario ha perso la connessione",
    noteYouDisconnected: "Connessione persa",
    noteOpponentIdle: "L'avversario ha saltato 3 turni di fila — serie persa per forfait",
    noteYouIdle: "Hai saltato 3 turni di fila — serie persa per forfait",
    noteOpponentNoShow: "L'avversario non è mai entrato",
    noteYouNoShow: "Non sei entrato in tempo",
    noteBothDisconnected: "Entrambi i giocatori si sono disconnessi",
    noteNoShow: "La partita non è iniziata in tempo",
    turnPillYou: "Tocca a te",
    turnPillOpponent: "Turno dell'avversario",
    skip: "Salta",
    requestDraw: "Proponi patta",
    drawRequested: "Patta proposta…",
    drawLocked: "Rifiutata — riprova tra qualche turno",
    drawOfferTitle: "L'avversario propone la patta",
    drawOfferBody: "Accetta per terminare la partita in parità e passare alla griglia successiva.",
    acceptDraw: "Accetta",
    declineDraw: "Rifiuta",
    drawDeclinedNote: "Patta rifiutata",
    gameOf: "Partita {n} di {m}",
    seriesLead: "Sei in vantaggio",
    seriesTrail: "L'avversario è in vantaggio",
    seriesLevel: "Parità",
    nextGameSoon: "La prossima griglia sta per arrivare…",
    gameWon: "Ti aggiudichi la partita {n}",
    gameLost: "L'avversario si aggiudica la partita {n}",
    gameDrawn: "Partita {n} in parità",
    noteBoardDead: "Nessuna linea rimasta per nessuno dei due",
    noteDrawAgreed: "Patta concordata",
    seriesWin: "Ti aggiudichi la serie",
    seriesLoss: "L'avversario si aggiudica la serie",
    seriesDraw: "Serie in parità",
    tapCellHint: "Tocca una casella, poi indica un calciatore che corrisponda a entrambi gli indizi",
    rematch: "Rivincita",
    waitingRematch: "In attesa dell'avversario…",
    rematchAccepted: "Rivincita accettata",
    declineRematch: "Rifiuta la rivincita",
    newOpponent: "Trova un nuovo avversario",
    backToPlay: "Torna alla home",
    you: "Tu",
    opponent: "Avversario",
    claimed: "Occupata",
    sampleAnswers: "Altre risposte valide",
    sampleAnswersBody: "Esempi diversi per ogni incrocio",
    xp: "XP ottenuti",
    coins: "Monete ottenute",
    signIn: "Accedi per giocare online",
    signInBody: "Il Tris di calcio è una modalità in tempo reale 1 contro 1. Accedi per sfidare un altro giocatore o un avversario intelligente.",
    goSignIn: "Vai all'accesso",
    unavailable: "Il Tris di calcio è temporaneamente non disponibile",
    unavailableBody: "Al momento non è stato possibile avviare la ricerca di un avversario. Il tuo account e i tuoi progressi sono al sicuro.",
    rulesTitle: "Come vengono valutate le risposte",
    famClub: "Squadra",
    famCountry: "Paese",
    famLeague: "Campionato",
    famManager: "Allenatore",
    famTeammate: "Compagno di squadra",
    famTrophy: "Trofeo",
    famWildcard: "Speciale",
    retry: "Riprova",
  },
  fr: {
    title: 'Morpion foot',
    opponentThinking: 'L’adversaire réfléchit…',
    searching: 'Recherche d’un adversaire',
    searchingBody: 'Recherche d’un joueur…',
    cancel: 'Annuler la recherche',
    cancelPick: 'Annuler',
    matching: 'Préparation du plateau…',
    ready: 'Adversaire trouvé',
    loading: 'Chargement du match',
    getReady: 'Prépare-toi',
    yourTurn: 'À toi de jouer',
    theirTurn: 'Tour de l’adversaire',
    pickCell: 'Choisis une case vide, puis cite un joueur de foot qui correspond aux deux indices.',
    answerPlaceholder: 'Saisis un joueur de foot…',
    submit: 'Valider',
    submitShort: 'Valider',
    correct: 'Case prise !',
    wrong: 'Cette réponse ne correspond pas aux deux indices.',
    ambiguous: 'Sois plus précis — indique le nom complet.',
    alreadyUsed: 'Ce joueur a déjà été cité.',
    paused: 'Match en pause',
    pausedBody: 'En attente du rétablissement de la connexion. Le chrono de ton tour est protégé.',
    opponentDisconnected: 'Adversaire déconnecté',
    opponentDisconnectedBody: 'S’il ne revient pas avant la fin du chrono, tu remportes le match.',
    selfDisconnected: 'Connexion perdue',
    selfDisconnectedBody: 'Reconnexion… Reviens avant la fin du chrono, sinon tu perdras le match.',
    reconnectingStrip: 'Reconnexion…',
    reconnectWindow: 'Temps restant pour te reconnecter',
    interrupted: 'Match interrompu temporairement',
    interruptedBody: 'Le match est en pause pendant le rétablissement du service de jeu.',
    report: 'Signaler une réponse manquante',
    reported: 'Signalement envoyé — merci',
    quit: 'Quitter le match',
    resultWin: 'Le plateau est à toi',
    resultLoss: 'L’adversaire remporte la partie',
    resultDraw: 'Match nul',
    noteOpponentLeft: 'L’adversaire a quitté le match',
    noteYouLeft: 'Tu as quitté le match',
    noteOpponentDisconnected: 'L’adversaire a perdu la connexion',
    noteYouDisconnected: 'Connexion perdue',
    noteOpponentIdle: 'L’adversaire a passé 3 tours de suite — série perdue par abandon',
    noteYouIdle: 'Tu as passé 3 tours de suite — série perdue par abandon',
    noteOpponentNoShow: 'L’adversaire ne s’est pas présenté',
    noteYouNoShow: 'Tu ne t’es pas présenté à temps',
    noteBothDisconnected: 'Les deux joueurs ont perdu la connexion',
    noteNoShow: 'Le match n’a pas commencé à temps',
    turnPillYou: 'À toi',
    turnPillOpponent: 'Tour de l’adversaire',
    skip: 'Passer',
    requestDraw: 'Proposer un match nul',
    drawRequested: 'Match nul proposé…',
    drawLocked: 'Proposition refusée — réessaie dans quelques tours',
    drawOfferTitle: 'L’adversaire propose un match nul',
    drawOfferBody: 'Accepte pour terminer cette partie sur un match nul et passer au plateau suivant.',
    acceptDraw: 'Accepter',
    declineDraw: 'Refuser',
    drawDeclinedNote: 'Match nul refusé',
    gameOf: 'Manche {n} sur {m}',
    seriesLead: 'Tu mènes',
    seriesTrail: 'L’adversaire mène',
    seriesLevel: 'Égalité',
    nextGameSoon: 'Prochaine manche bientôt…',
    gameWon: 'Tu remportes la manche {n}',
    gameLost: 'L’adversaire remporte la manche {n}',
    gameDrawn: 'Manche {n} : match nul',
    noteBoardDead: 'Aucun des deux joueurs ne peut encore former une ligne',
    noteDrawAgreed: 'Match nul accepté',
    seriesWin: 'Tu remportes la série',
    seriesLoss: 'L’adversaire remporte la série',
    seriesDraw: 'Série à égalité',
    tapCellHint: 'Touche une case, puis cite un joueur qui correspond aux deux indices',
    rematch: 'Revanche',
    waitingRematch: 'En attente de l’adversaire…',
    rematchAccepted: 'Revanche acceptée',
    declineRematch: 'Refuser la revanche',
    newOpponent: 'Trouver un autre adversaire',
    backToPlay: 'Retour à l’accueil',
    you: 'Toi',
    opponent: 'Adversaire',
    claimed: 'Prise',
    sampleAnswers: 'Autres réponses valides',
    sampleAnswersBody: 'Exemples différents pour chaque intersection',
    xp: 'XP obtenus',
    coins: 'Pièces gagnées',
    signIn: 'Connecte-toi pour jouer en ligne',
    signInBody: 'Morpion foot est un mode en direct en 1 contre 1. Connecte-toi pour jouer contre un autre joueur ou un bot.',
    goSignIn: 'Se connecter',
    unavailable: 'Morpion foot est temporairement indisponible',
    unavailableBody: 'Impossible de lancer la recherche d’adversaires. Ton compte et ta progression sont en sécurité.',
    rulesTitle: 'Comment les réponses sont validées',
    famClub: 'Club',
    famCountry: 'Pays',
    famLeague: 'Championnat',
    famManager: 'Entraîneur',
    famTeammate: 'Coéquipier',
    famTrophy: 'Trophée',
    famWildcard: 'Spécial',
    retry: 'Réessayer',
  },
  el: {
    title: 'Ποδοσφαιρική τρίλιζα',
    opponentThinking: 'Ο αντίπαλος σκέφτεται…',
    searching: 'Αναζήτηση αντιπάλου',
    searchingBody: 'Αναζήτηση παίκτη…',
    cancel: 'Ακύρωση αναζήτησης',
    cancelPick: 'Ακύρωση',
    matching: 'Ετοιμασία ταμπλό…',
    ready: 'Βρέθηκε αντίπαλος',
    loading: 'Φόρτωση αγώνα',
    getReady: 'Ετοιμάσου',
    yourTurn: 'Η σειρά σου',
    theirTurn: 'Η σειρά του αντιπάλου',
    pickCell: 'Διάλεξε ένα κενό τετράγωνο και πες έναν ποδοσφαιριστή που ταιριάζει και στα δύο στοιχεία.',
    answerPlaceholder: 'Γράψε έναν ποδοσφαιριστή…',
    submit: 'Υποβολή',
    submitShort: 'Υποβολή',
    correct: 'Το τετράγωνο είναι δικό σου!',
    wrong: 'Αυτή η απάντηση δεν ταιριάζει και στα δύο στοιχεία.',
    ambiguous: 'Γίνε πιο συγκεκριμένος — γράψε ολόκληρο το όνομα.',
    alreadyUsed: 'Αυτός ο ποδοσφαιριστής έχει ήδη χρησιμοποιηθεί.',
    paused: 'Ο αγώνας έχει παγώσει',
    pausedBody: 'Περιμένουμε να αποκατασταθεί η σύνδεση. Ο χρόνος της σειράς σου παραμένει προστατευμένος.',
    opponentDisconnected: 'Ο αντίπαλος αποσυνδέθηκε',
    opponentDisconnectedBody: 'Αν δεν επιστρέψει πριν τελειώσει το χρονόμετρο, κερδίζεις τον αγώνα.',
    selfDisconnected: 'Η σύνδεση χάθηκε',
    selfDisconnectedBody: 'Επανασύνδεση… επέστρεψε πριν τελειώσει το χρονόμετρο, αλλιώς ο αγώνας χάνεται με εγκατάλειψη.',
    reconnectingStrip: 'Επανασύνδεση…',
    reconnectWindow: 'Χρόνος που απομένει για επανασύνδεση',
    interrupted: 'Ο αγώνας διακόπηκε προσωρινά',
    interruptedBody: 'Ο αγώνας έχει παγώσει με ασφάλεια όσο αποκαθιστούμε την υπηρεσία του παιχνιδιού.',
    report: 'Αναφορά απάντησης που λείπει',
    reported: 'Αναφέρθηκε — ευχαριστούμε',
    quit: 'Αποχώρηση από τον αγώνα',
    resultWin: 'Νίκη στο ταμπλό',
    resultLoss: 'Νίκη του αντιπάλου',
    resultDraw: 'Ισοπαλία στο ταμπλό',
    noteOpponentLeft: 'Ο αντίπαλος αποχώρησε από τον αγώνα',
    noteYouLeft: 'Αποχώρηση από τον αγώνα',
    noteOpponentDisconnected: 'Ο αντίπαλος έχασε τη σύνδεση',
    noteYouDisconnected: 'Απώλεια σύνδεσης',
    noteOpponentIdle: 'Ο αντίπαλος έχασε 3 συνεχόμενες σειρές — η σειρά αγώνων χάθηκε με εγκατάλειψη',
    noteYouIdle: 'Απουσία σε 3 συνεχόμενες σειρές — η σειρά αγώνων χάθηκε με εγκατάλειψη',
    noteOpponentNoShow: 'Ο αντίπαλος δεν συνδέθηκε',
    noteYouNoShow: 'Δεν έγινε σύνδεση εγκαίρως',
    noteBothDisconnected: 'Αποσυνδέθηκαν και οι δύο παίκτες',
    noteNoShow: 'Ο αγώνας δεν ξεκίνησε εγκαίρως',
    turnPillYou: 'Η σειρά σου',
    turnPillOpponent: 'Η σειρά του αντιπάλου',
    skip: 'Παράλειψη',
    requestDraw: 'Πρότεινε ισοπαλία',
    drawRequested: 'Προτάθηκε ισοπαλία…',
    drawLocked: 'Απορρίφθηκε — δοκίμασε ξανά σε λίγες σειρές',
    drawOfferTitle: 'Ο αντίπαλος προτείνει ισοπαλία',
    drawOfferBody: 'Αποδέξου για να λήξει αυτός ο αγώνας ισόπαλος και να περάσετε στο επόμενο ταμπλό.',
    acceptDraw: 'Αποδοχή',
    declineDraw: 'Απόρριψη',
    drawDeclinedNote: 'Η ισοπαλία απορρίφθηκε',
    gameOf: 'Αγώνας {n} από {m}',
    seriesLead: 'Προηγείσαι',
    seriesTrail: 'Προηγείται ο αντίπαλος',
    seriesLevel: 'Ισοπαλία',
    nextGameSoon: 'Το επόμενο ταμπλό ξεκινά σύντομα…',
    gameWon: 'Νίκη στον αγώνα {n}',
    gameLost: 'Νίκη του αντιπάλου στον αγώνα {n}',
    gameDrawn: 'Ισοπαλία στον αγώνα {n}',
    noteBoardDead: 'Κανείς από τους δύο δεν μπορεί πλέον να σχηματίσει γραμμή',
    noteDrawAgreed: 'Συμφωνήθηκε ισοπαλία',
    seriesWin: 'Νίκη στη σειρά αγώνων',
    seriesLoss: 'Νίκη του αντιπάλου στη σειρά αγώνων',
    seriesDraw: 'Ισοπαλία στη σειρά αγώνων',
    tapCellHint: 'Πάτησε ένα τετράγωνο και πες έναν ποδοσφαιριστή που ταιριάζει και στα δύο στοιχεία',
    rematch: 'Ρεβάνς',
    waitingRematch: 'Αναμονή αντιπάλου…',
    rematchAccepted: 'Η ρεβάνς έγινε αποδεκτή',
    declineRematch: 'Απόρριψη ρεβάνς',
    newOpponent: 'Βρες νέο αντίπαλο',
    backToPlay: 'Επιστροφή στην αρχική',
    you: 'Εσύ',
    opponent: 'Αντίπαλος',
    claimed: 'Κατειλημμένο',
    sampleAnswers: 'Άλλες αποδεκτές απαντήσεις',
    sampleAnswersBody: 'Διαφορετικά παραδείγματα για κάθε διασταύρωση',
    xp: 'XP που κέρδισες',
    coins: 'Νομίσματα που κέρδισες',
    signIn: 'Συνδέσου για να παίξεις online',
    signInBody: 'Η Ποδοσφαιρική τρίλιζα είναι μια ζωντανή λειτουργία 1 εναντίον 1. Συνδέσου για να παίξεις με άλλον παίκτη ή ένα έξυπνο bot.',
    goSignIn: 'Σύνδεση',
    unavailable: 'Η Ποδοσφαιρική τρίλιζα δεν είναι προσωρινά διαθέσιμη',
    unavailableBody: 'Δεν μπορέσαμε να ξεκινήσουμε την αναζήτηση αντιπάλου τώρα. Ο λογαριασμός και η πρόοδός σου είναι ασφαλή.',
    rulesTitle: 'Πώς μετράνε οι απαντήσεις',
    famClub: 'Σύλλογος',
    famCountry: 'Χώρα',
    famLeague: 'Πρωτάθλημα',
    famManager: 'Προπονητής',
    famTeammate: 'Συμπαίκτης',
    famTrophy: 'Τίτλος',
    famWildcard: 'Ειδικό',
    retry: 'Δοκίμασε ξανά',
  },
} as const;

type FootballGridCopy = (typeof FOOTBALL_GRID_COPY)[keyof typeof FOOTBALL_GRID_COPY];


// ── Match HUD (top of the board): players · series score · turn · clock · actions ──
/** The language a copy object belongs to, for the lines kept beside it (gridFeedback.copy). */
function localeOfCopy(copy: FootballGridCopy): Locale {
  return (Object.keys(FOOTBALL_GRID_COPY) as Locale[]).find((key) => FOOTBALL_GRID_COPY[key] === copy) ?? 'en';
}

/** Series this page has already asked "Skip your turn?" in: one question per series, also across its boards. */
const skipConfirmed = new Set<string>();

/** What the turn pill says, and how loudly: only a live turn belongs to somebody. */
export function gridTurnPill(state: FootballGridState, selfUserId: string | null, rivalName: string, copy: FootballGridCopy, fb: GridFeedbackCopy): { text: string; mine: boolean } {
  if (state.phase === 'paused' || state.phase === 'service_interruption') return { text: fb.pillPaused, mine: false };
  if (state.phase === 'countdown' || state.phase === 'handoff' || state.phase === 'loading') {
    const mine = state.openerUserId === selfUserId;
    return { text: mine ? fb.youStart : fillFeedback(fb.rivalStarts, { name: rivalName }), mine };
  }
  if (challengeOpen(state)) return { text: fb.pillChallenge, mine: false };
  const mine = state.phase === 'turn' && state.currentPlayerUserId === selfUserId;
  return { text: mine ? copy.turnPillYou : copy.turnPillOpponent, mine };
}

export function GridHud({
  state,
  series,
  selfUserId,
  selfName,
  selfCustomization,
  opponent,
  remaining,
  isMyTurn,
  copy,
  pendingCommand,
  myOfferPending,
  onSkip,
  onOfferDraw,
  selfRankPoints = null,
  opponentRankPoints = null,
  skipConfirmKey = null,
  result = null,
}: {
  state: FootballGridState;
  series: FootballGridSeriesInfo | null;
  selfUserId: string | null;
  selfName: string;
  selfCustomization: Parameters<typeof AvatarDisplay>[0]['customization'];
  selfRankPoints?: number | null;
  opponentRankPoints?: number | null;
  opponent: OpponentInfo | null;
  remaining: number;
  isMyTurn: boolean;
  copy: FootballGridCopy;
  pendingCommand: boolean;
  myOfferPending: boolean;
  onSkip: () => void;
  onOfferDraw: () => void;
  /** The first skip of this series (or match) asks first; null never asks (training, labs). */
  skipConfirmKey?: string | null;
  /** A finished board held on screen: how it ended takes the place of the turn, the clock and the actions. */
  result?: { title: string; note?: string | null; next?: string | null; tone: 'win' | 'loss' | 'draw' } | null;
}) {
  const fb = GRID_FEEDBACK_COPY[localeOfCopy(copy)];
  const fullTurnMs = state.settings?.turnMs ?? Math.max(FOOTBALL_GRID_DEFAULT_TURN_MS, state.turnRemainingMs ?? 0);
  // A turn that follows an answer carries the seconds its ball is in the air: the clock reads full until they are spent.
  const answering = state.phase === 'turn' && !challengeOpen(state);
  const shown = answering ? Math.min(remaining, fullTurnMs) : remaining;
  const seconds = Math.max(0, Math.ceil(shown / 1_000));
  const ratio = state.phase === 'turn' ? Math.min(1, Math.max(0, shown / fullTurnMs)) : 0;
  const myWins = selfUserId ? series?.wins[selfUserId] ?? 0 : 0;
  const theirWins = opponent ? series?.wins[opponent.id] ?? 0 : 0;
  const me = state.players.find((player) => player.userId === selfUserId);
  const offerLocked = Boolean(me && (me.drawOfferLockedUntilTurn ?? 0) > state.turnNumber);
  const offerByOpponent = Boolean(state.drawOffer && state.drawOffer.byUserId !== selfUserId);
  const canOffer = state.phase === 'turn' && !state.drawOffer && !offerLocked && !pendingCommand;
  const live = state.phase === 'turn';
  const pill = gridTurnPill(state, selfUserId, opponent?.username ?? copy.opponent, copy, fb);
  const [asking, setAsking] = useState(false);
  const canSkip = isMyTurn && !pendingCommand;
  if (asking && !canSkip) setAsking(false);
  const skip = () => {
    if (skipConfirmKey && !skipConfirmed.has(skipConfirmKey)) { setAsking(true); return; }
    onSkip();
  };
  const confirmSkip = () => {
    if (skipConfirmKey) skipConfirmed.add(skipConfirmKey);
    setAsking(false);
    onSkip();
  };
  return (
    <div className="px-1 py-2">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 max-sm:px-9">
        <div className="flex min-w-0 items-center gap-2 max-sm:flex-col max-sm:gap-0">
          <MatchHudAvatar customization={selfCustomization ?? null} side="player" rankPoints={selfRankPoints} />
          <span dir="auto" className="max-w-full truncate font-poppins text-xs font-black uppercase text-white">{selfName}</span>
        </div>
        <div className="flex flex-col items-center">
          <div className="scoreline flex h-9 min-w-[88px] items-center justify-center rounded-xl bg-brand-blue px-3 font-poppins text-xl font-black tabular-nums text-white">
            {myWins}<span className="mx-1.5 text-white/60">–</span>{theirWins}
          </div>
          {series && series.format !== 'single' && (
            <span className="mt-0.5 flex items-center gap-1.5 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/50">
              {fill(copy.gameOf, { n: series.gameIndex, m: footballGridSeriesGames(series.format) })}
              {/* A drawn board moves neither number: without this a series can read 1 – 0 after three boards. */}
              {series.draws > 0 && <span data-grid-anchor="draws" className="rounded-full bg-brand-yellow/15 px-1.5 py-px text-brand-yellow">{fillFeedback(fb.draws, { n: series.draws })}</span>}
            </span>
          )}
        </div>
        <div className="flex min-w-0 items-center justify-end gap-2 max-sm:flex-col-reverse max-sm:gap-0">
          <span dir="auto" className="max-w-full truncate font-poppins text-xs font-black uppercase text-white">{opponent?.username ?? copy.opponent}</span>
          <MatchHudAvatar
            customization={opponent?.avatarCustomization ?? { base: opponent?.avatarUrl ?? undefined }}
            side="opponent"
            flipped
            rankPoints={opponentRankPoints}
          />
        </div>
      </div>
      {result ? (
        <div className="mt-2 text-center" role="status" aria-live="polite" data-grid-anchor="board-result">
          <p className={cn('font-poppins text-base font-black uppercase leading-tight', result.tone === 'win' ? 'text-brand-green-light' : result.tone === 'draw' ? 'text-brand-yellow' : 'text-brand-red-soft')}>{result.title}</p>
          {(result.note || result.next) && (
            <p className="mt-0.5 font-poppins text-[11px] font-bold text-white/65">{[result.note, result.next].filter(Boolean).join(' · ')}</p>
          )}
        </div>
      ) : (
        <>
          <div className="mt-2 flex items-center gap-3">
            <span
              className={cn(
                'max-w-[55%] shrink-0 truncate rounded-full px-3 py-1 font-poppins text-[11px] font-black uppercase tracking-wide',
                pill.mine ? 'bg-brand-yellow text-black' : 'bg-white/10 text-white/70',
              )}
              aria-live="polite"
              data-grid-anchor="turn-pill"
            >
              {pill.text}
            </span>
            <div className="flex min-w-0 flex-1 items-center gap-2" data-grid-anchor="turn-timer">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className={cn('h-full rounded-full transition-[width] duration-100', ratio < 0.25 ? 'bg-brand-red' : 'bg-brand-yellow')}
                  style={{ width: `${ratio * 100}%` }}
                />
              </div>
              <span className={cn('w-8 text-right font-poppins text-lg font-black tabular-nums', ratio < 0.25 && live ? 'text-brand-red' : 'text-brand-yellow')}>
                {live ? seconds : '–'}
              </span>
            </div>
          </div>
          {/* Two quiet controls at the two ends of the row: a skip ends the turn, so it sits well away from the draw. */}
          <div className="mt-2 flex items-center justify-between gap-2" data-grid-anchor="hud-actions">
            <Popover open={asking} onOpenChange={(open) => { if (!open) setAsking(false); }}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  onClick={(event) => { event.preventDefault(); skip(); }}
                  disabled={!canSkip}
                  data-grid-anchor="skip"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 font-poppins text-[11px] font-bold text-white/60 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-35"
                >
                  <SkipForward className="size-3.5" aria-hidden="true" />
                  {fb.skipTurn}
                </button>
              </PopoverTrigger>
              <PopoverContent side="bottom" align="start" collisionPadding={12} role="alertdialog" aria-label={fb.skipConfirmTitle}
                className="w-72 max-w-[calc(100vw-1.5rem)] border-white/20 bg-surface-card p-4 text-start text-white shadow-xl">
                <p className="font-poppins text-sm font-black">{fb.skipConfirmTitle}</p>
                <p className="mt-1 font-poppins text-xs font-semibold leading-relaxed text-white/65">{fb.skipConfirmBody}</p>
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={() => setAsking(false)} className="h-10 flex-1 rounded-xl bg-brand-green font-poppins text-xs font-black uppercase text-white hover:bg-brand-green-deep">{fb.skipConfirmNo}</button>
                  <button type="button" onClick={confirmSkip} className="h-10 flex-1 rounded-xl border-2 border-white/15 font-poppins text-xs font-black uppercase text-white/80 hover:bg-white/5">{fb.skipConfirmYes}</button>
                </div>
              </PopoverContent>
            </Popover>
            <button
              type="button"
              onClick={onOfferDraw}
              disabled={!canOffer || offerByOpponent}
              title={offerLocked ? copy.drawLocked : undefined}
              data-grid-anchor="draw"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-brand-orange/50 px-2.5 font-poppins text-[11px] font-bold text-brand-orange transition-colors hover:bg-brand-orange/10 disabled:opacity-35"
            >
              <Flag className="size-3.5" aria-hidden="true" />
              {myOfferPending ? copy.drawRequested : copy.requestDraw}
            </button>
          </div>
          {offerLocked && !state.drawOffer && (
            <p className="mt-1.5 text-center font-poppins text-[10px] font-bold text-white/45">{copy.drawLocked}</p>
          )}
        </>
      )}
    </div>
  );
}

// ── Incoming draw offer ────────────────────────────────────────────────────────
export function DrawOfferPrompt({ copy, pending, onRespond }: { copy: FootballGridCopy; pending: boolean; onRespond: (accept: boolean) => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      role="dialog"
      aria-live="assertive"
      data-draw-offer
      className="mt-3 rounded-2xl border-2 border-brand-orange bg-brand-orange/10 p-3 text-center"
    >
      <p className="font-poppins text-sm font-black uppercase tracking-wide text-brand-orange">{copy.drawOfferTitle}</p>
      <p className="mt-1 font-poppins text-[12px] font-semibold text-white/70">{copy.drawOfferBody}</p>
      <div className="mt-2.5 flex gap-2">
        <button type="button" disabled={pending} onClick={() => onRespond(true)} className="h-10 flex-1 rounded-xl bg-brand-green font-poppins text-xs font-black uppercase text-white hover:bg-brand-green-deep disabled:opacity-50">{copy.acceptDraw}</button>
        <button type="button" disabled={pending} onClick={() => onRespond(false)} className="h-10 flex-1 rounded-xl border-2 border-white/15 font-poppins text-xs font-black uppercase text-white/80 hover:bg-white/5 disabled:opacity-50">{copy.declineDraw}</button>
      </div>
    </motion.div>
  );
}

// ── Between games of a series ──────────────────────────────────────────────────
export function SeriesSplash({
  result,
  selfUserId,
  selfName,
  selfCustomization,
  opponent,
  countdownSeconds,
  copy,
  nextOpenerUserId = null,
}: {
  result: FootballGridLastGameResult;
  selfUserId: string | null;
  selfName: string;
  selfCustomization: Parameters<typeof AvatarDisplay>[0]['customization'];
  opponent: OpponentInfo | null;
  countdownSeconds: number | null;
  copy: FootballGridCopy;
  /** Whose move the next board opens with, once that board is known. */
  nextOpenerUserId?: string | null;
}) {
  const fb = GRID_FEEDBACK_COPY[localeOfCopy(copy)];
  const series = result.series;
  const myWins = selfUserId ? series.wins[selfUserId] ?? 0 : 0;
  const theirWins = rivalWins(series, selfUserId);
  const gameTitle = !result.winnerUserId
    ? fill(copy.gameDrawn, { n: series.gameIndex })
    : result.winnerUserId === selfUserId
      ? fill(copy.gameWon, { n: series.gameIndex })
      : fill(copy.gameLost, { n: series.gameIndex });
  const lead = myWins === theirWins ? copy.seriesLevel : myWins > theirWins ? copy.seriesLead : copy.seriesTrail;
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-surface-page-alt bg-cover bg-center bg-no-repeat px-5 py-10 text-center font-poppins text-white" style={GRID_BACKGROUND_STYLE}>
      <p className="text-xs font-black uppercase tracking-[0.22em] text-white/40">{fill(copy.gameOf, { n: series.gameIndex + 1, m: footballGridSeriesGames(series.format) })}</p>
      <h1 className={cn('mt-2 text-[2.2rem] font-black uppercase leading-[1.2] sm:text-[2.8rem]', !result.winnerUserId ? 'text-brand-yellow' : result.winnerUserId === selfUserId ? 'text-brand-green' : 'text-brand-red')}>
        {gameTitle}
      </h1>
      {completionNote(result.completionReason, result.winnerUserId === selfUserId, !result.winnerUserId, copy) && (
        <p className="mt-1 text-sm font-semibold text-white/60">{completionNote(result.completionReason, result.winnerUserId === selfUserId, !result.winnerUserId, copy)}</p>
      )}
      <div className="mt-7 grid w-full max-w-md grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="flex min-w-0 flex-col items-center gap-2">
          <AvatarDisplay customization={selfCustomization} size="lg" shape="square" assetResolver={resolveGridAvatarAsset} />
          <span dir="auto" className="w-full truncate text-center text-sm font-semibold uppercase">{selfName}</span>
        </div>
        <div className="scoreline flex h-[51px] min-w-[120px] items-center justify-center rounded-[20px] bg-brand-blue px-6 text-[32px] font-semibold tabular-nums">
          {myWins}<span className="mx-1.5 text-white/60">–</span>{theirWins}
        </div>
        <div className="flex min-w-0 flex-col items-center gap-2">
          <AvatarDisplay customization={opponent?.avatarCustomization ?? { base: opponent?.avatarUrl ?? undefined }} size="lg" shape="square" className="-scale-x-100" assetResolver={resolveGridAvatarAsset} />
          <span dir="auto" className="w-full truncate text-center text-sm font-semibold uppercase">{opponent?.username ?? copy.opponent}</span>
        </div>
      </div>
      <p className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs font-black uppercase tracking-wide text-brand-yellow">
        <span>{lead}</span>
        {series.draws > 0 && <span data-grid-anchor="draws" className="rounded-full bg-brand-yellow/15 px-2 py-0.5">{fillFeedback(fb.draws, { n: series.draws })}</span>}
      </p>
      {nextOpenerUserId && (
        <p data-grid-anchor="starts" dir="auto" className="mt-3 text-sm font-black uppercase tracking-wide text-white/80">
          {nextOpenerUserId === selfUserId ? fb.youStart : fillFeedback(fb.rivalStarts, { name: opponent?.username ?? copy.opponent })}
        </p>
      )}
      <div className="mt-8 flex items-center gap-2 text-white/60">
        {countdownSeconds !== null ? (
          <span className="font-poppins text-3xl font-black tabular-nums text-brand-yellow">{countdownSeconds}</span>
        ) : (
          <>
            <LoaderCircle className="size-4 animate-spin text-brand-yellow" aria-hidden="true" />
            <span className="text-sm font-semibold">{copy.nextGameSoon}</span>
          </>
        )}
      </div>
    </main>
  );
}

const FOOTBALL_GRID_DEFAULT_TURN_MS = 40_000;

export function footballGridSeriesGames(format: FootballGridSeriesInfo['format']): number {
  if (format === 'bo7') return 7;
  if (format === 'bo5') return 5;
  return format === 'bo3' ? 3 : 1;
}

interface GridClock { deadlineAt: string | null; serverTimeOffsetMs: number; frozen?: boolean; startedAt?: string }

/** Whole seconds, rounded up: every start screen reads in seconds. In a turn only its last five matter outside the clock. */
const inSeconds = (ms: number) => Math.ceil(ms / 1_000) * 1_000;
const lastSeconds = (ms: number) => (ms <= 0 ? 0 : ms <= 5_000 ? 5_000 : 6_000);

/** Time left. `round` keeps a screen that needs only rough time from drawing itself again on every tick. */
function useRemaining({ deadlineAt, serverTimeOffsetMs, frozen = false, startedAt }: GridClock, round?: (ms: number) => number): number {
  const [remaining, setRemaining] = useState(() => {
    const deadline = deadlineAt ? Date.parse(deadlineAt) : NaN;
    const left = Number.isFinite(deadline) ? Math.max(0, deadline - (Date.now() + serverTimeOffsetMs)) : 0;
    return round ? round(left) : left;
  });
  useEffect(() => {
    // A live answer check stops both clocks: the shown time stays where it was until the next state.
    if (frozen) return;
    const update = () => {
      const deadline = deadlineAt ? Date.parse(deadlineAt) : Number.NaN;
      const left = Number.isFinite(deadline) ? Math.max(0, deadline - (Date.now() + serverTimeOffsetMs)) : 0;
      setRemaining(round ? round(left) : left);
    };
    update();
    const interval = window.setInterval(update, 100);
    return () => window.clearInterval(interval);
  }, [deadlineAt, serverTimeOffsetMs, frozen, round]);
  // Both players, including a rejoining tab, freeze at the server's original check time.
  if (frozen && startedAt && deadlineAt) {
    const left = Date.parse(deadlineAt) - Date.parse(startedAt);
    if (Number.isFinite(left)) return round ? round(Math.max(0, left)) : Math.max(0, left);
  }
  return remaining;
}

/** Only what is drawn in here follows the clock; the board and the stage around it stay as they are. */
function Ticking({ clock, children }: { clock: GridClock; children: (remaining: number) => ReactNode }) {
  return children(useRemaining(clock));
}

/**
 * The answer being typed lives here, so a keystroke draws the panel and not the whole match. What is typed in a
 * square stays with that square for the whole board: closing the sheet, a name the game asks more about, or the
 * clock running out all leave it where it was. Only an answer that was judged (right, wrong, already used) is done with.
 */
function LiveAnswerPanel({ matchId, settled, onSend, verdict, ...panel }: Omit<Parameters<typeof FootballGridTurnPanel>[0], 'answer' | 'onAnswerChange' | 'onSubmit' | 'onPick'> & {
  matchId: string;
  /** The last judged answer: its square's text is dropped. */
  settled: { key: string; cell: number } | null;
  /** True when the answer went out. `player`: the suggestion that was tapped. */
  onSend: (text: string, player?: GridTypeaheadPlayer) => boolean;
}) {
  const [drafts, setDrafts] = useState<{ match: string; byCell: Record<number, string> }>({ match: matchId, byCell: {} });
  if (drafts.match !== matchId) setDrafts({ match: matchId, byCell: {} });
  const [settledKey, setSettledKey] = useState<string | null>(null);
  if (settled && settled.key !== settledKey) {
    setSettledKey(settled.key);
    if (drafts.match === matchId && drafts.byCell[settled.cell] !== undefined) {
      setDrafts({ match: matchId, byCell: Object.fromEntries(Object.entries(drafts.byCell).filter(([key]) => Number(key) !== settled.cell)) });
    }
  }
  const byCell = drafts.match === matchId ? drafts.byCell : {};
  const cell = panel.selectedCell;
  const answer = cell === null ? '' : byCell[cell] ?? '';
  const setAnswer = (text: string) => {
    if (cell !== null) setDrafts((current) => ({ match: matchId, byCell: { ...(current.match === matchId ? current.byCell : {}), [cell]: text } }));
  };
  // The clock ran out on a square with something typed: that text is what the sheet shows, and what it keeps.
  const shown = verdict?.kind === 'timeout' && verdict.cell !== null ? { ...verdict, text: byCell[verdict.cell] ?? '' } : verdict;
  return (
    <FootballGridTurnPanel
      {...panel}
      verdict={shown}
      answer={answer}
      onAnswerChange={setAnswer}
      onSubmit={(event) => { event.preventDefault(); onSend(answer); }}
      onPick={(text, player) => { onSend(text, player); }}
    />
  );
}

/** True from `delayMs` after `key` appears until `holdMs` later; a new key starts over. */
function useShownFor(key: string | null, delayMs: number, holdMs: number): boolean {
  const [state, setState] = useState<{ key: string | null; on: boolean }>({ key, on: key !== null && delayMs <= 0 });
  if (state.key !== key) setState({ key, on: key !== null && delayMs <= 0 });
  useEffect(() => {
    if (key === null) return;
    const show = delayMs > 0 ? window.setTimeout(() => setState((current) => (current.key === key ? { key, on: true } : current)), delayMs) : null;
    const hide = window.setTimeout(() => setState((current) => (current.key === key ? { key, on: false } : current)), delayMs + holdMs);
    return () => { if (show !== null) window.clearTimeout(show); window.clearTimeout(hide); };
  }, [key, delayMs, holdMs]);
  return state.key === key && state.on;
}

/** How long a refusal stays in the sheet, and a line about the rival under the board. */
const GRID_VERDICT_SHOWN_MS = 5_000;
const GRID_TIMEOUT_SHOWN_MS = 3_500;
const GRID_EVENT_SHOWN_MS = 4_000;
/**
 * A finished board of a series that goes on is held on screen until the next one is ready to be revealed. If that
 * never comes (an older server takes 7 s + 8 s, a slow connection longer), the score screen takes over after this.
 */
const GRID_BOARD_HOLD_MAX_MS = 17_000;

const GRID_AVATAR_FALLBACK = footballGridAssetUrl('/assets/store/avatars/avatar_male_white.webp')!;
const GRID_BACKGROUND = footballGridAssetUrl('/assets/bg-pattern.webp')!;
export const GRID_BACKGROUND_STYLE = { backgroundImage: `url(${GRID_BACKGROUND})` };
/** Mode accent — matches the Tic Tac Toe card on /play (colors.red.mid). */
const GRID_ACCENT = '#E04242';
const FOOTBALL_GRID_BOARD_REVEAL_MS = 3_000;

const resolveGridAvatarAsset = (asset: string) => footballGridAssetUrl(asset) ?? GRID_AVATAR_FALLBACK;

// The board assembles during the 5s pre-match countdown: headers and cells
// pop in one by one (mount-time stagger — the board is hidden behind the
// loading overlay until the countdown phase reveals it).
const BOARD_BUILD_CONTAINER = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } },
} as const;
const BOARD_BUILD_ITEM = {
  hidden: { opacity: 0, scale: 0.5, y: 10 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 380, damping: 26 } },
} as const;

export function CriterionHeader({
  criterion,
  locale,
  axis,
}: {
  criterion: FootballGridCriterionView;
  locale: Locale;
  axis: 'column' | 'row';
}) {
  const label = localizedCriterionLabel(criterion, locale);
  const presentation = criterionPresentation(criterion, locale);
  const explanation = criterionExplanation(criterion, locale);
  const portrait = criterion.family === 'manager' || criterion.family === 'teammate';
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" aria-label={label} className={cn(
          'relative grid h-full w-full min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)] justify-items-center gap-1 overflow-hidden rounded-2xl border px-2 pb-2 pt-2.5 text-center [container-type:inline-size] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
          axis === 'row' ? 'border-white/10 bg-gradient-to-b from-brand-blue to-brand-blue/75 text-white' : 'border-yellow-200/40 bg-gradient-to-b from-brand-yellow-soft to-brand-yellow text-black/80',
        )}>
          <span aria-hidden="true" className="absolute right-1.5 top-1 text-[9px] font-bold opacity-45">ⓘ</span>
          <span className={cn('relative block h-[clamp(32px,46cqw,44px)] min-h-0 min-w-0 overflow-hidden', portrait ? 'w-[clamp(32px,46cqw,44px)] rounded-full' : 'w-full max-w-[72px]', criterion.family === 'league' && 'rounded-md bg-white px-1 py-0.5')}>
            <CriterionAsset criterion={criterion} className="absolute inset-0 size-full" />
          </span>
          <span lang={locale} className="flex h-full w-full min-h-0 min-w-0 flex-col items-center justify-center gap-0.5 overflow-hidden font-poppins">
            {presentation.eyebrow && <span className="line-clamp-2 w-full min-w-0 text-[8px] font-medium leading-[1.15] opacity-75 [overflow-wrap:anywhere]">{presentation.eyebrow}</span>}
            <span className={cn('w-full min-w-0 text-[clamp(9px,12cqw,11px)] font-extrabold leading-[1.15] [overflow-wrap:anywhere]', presentation.eyebrow ? 'line-clamp-2' : 'line-clamp-3')}>{presentation.title}</span>
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" collisionPadding={12} aria-label={label} lang={locale}
        className="max-h-[var(--radix-popover-content-available-height)] w-80 max-w-[calc(100vw-1.5rem)] overflow-y-auto border-white/20 bg-surface-card p-4 text-start text-sm text-white shadow-xl">
        <h3 className="break-words font-bold leading-snug">{label}</h3>
        {explanation && <p className="mt-2 break-words font-normal leading-relaxed text-white/90">{explanation}</p>}
        <p className="mt-3 border-t border-white/15 pt-3 text-xs font-normal leading-relaxed text-white/65">{BOTH_CLUES_EXPLANATION[locale]}</p>
      </PopoverContent>
    </Popover>
  );
}

function ClaimedCell({ claim, isMine, claimedLabel, displayName, portrait }: { claim: FootballGridClaimState; isMine: boolean; claimedLabel: string; displayName?: string | null; portrait?: ReactNode }) {
  return (
    <motion.div
      initial={{ scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 18 }}
      className="absolute inset-0 flex flex-col items-center justify-center gap-1 overflow-hidden p-1"
    >
      {portrait ?? (
        <FootballGridPortrait
          source={claim.imageUrl}
          playerId={claim.footballPlayerId}
          className="size-11 shadow-[0_5px_15px_rgba(0,0,0,.35)] sm:size-12"
        />
      )}
      <StageLabel className={cn('w-full flex-1 font-poppins text-[9px] font-black leading-tight sm:text-[10px]', isMine ? 'text-brand-cyan' : 'text-brand-red-soft')}>
        {displayName ?? claim.displayName ?? claimedLabel}
      </StageLabel>
      <motion.span
        className="pointer-events-none absolute inset-0 rounded-xl border-2"
        style={{ borderColor: isMine ? '#1CB0F6' : '#FF4B4B' }}
        initial={{ opacity: 0.9, scale: 1 }}
        animate={{ opacity: 0, scale: 1.22 }}
        transition={{ duration: 0.65, ease: 'easeOut' }}
      />
    </motion.div>
  );
}

/** A footballer who would have counted in a square, as the finished board names him. */
export interface GridRecapPlayer {
  playerId: string;
  name: string;
  nameKa?: string | null;
  nameRu?: string | null;
  nameEl?: string | null;
  nameAr?: string | null;
  imageUrl?: string | null;
  imageAssetKey?: string | null;
}

/** Up to three answers that would have taken a square nobody claimed, written into it once the board is over. */
function RecapCell({ players, locale, delayMs, index }: { players: ReadonlyArray<GridRecapPlayer>; locale: Locale; delayMs: number; index: number }) {
  return (
    <span data-grid-recap className="absolute inset-0 flex flex-col justify-center gap-[3px] overflow-hidden px-1.5 py-1 text-start">
      {players.slice(0, 3).map((player, row) => {
        const name = localizedPlayerName(locale, player.name, player);
        return (
          <motion.span
            key={player.playerId}
            title={name}
            className="flex min-w-0 items-center gap-1"
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: delayMs / 1_000 + index * 0.05 + row * 0.12, duration: 0.25 }}
          >
            <FootballGridPortrait source={player.imageUrl ?? player.imageAssetKey} playerId={player.playerId} className="size-[18px] shrink-0 !ring-1" />
            <span dir="auto" className="min-w-0 line-clamp-2 break-words font-poppins text-[9.5px] font-bold leading-[1.08] text-white/90">{name}</span>
          </motion.span>
        );
      })}
    </span>
  );
}

/** The footballers to write into the open squares of a finished board: up to three each, none of them one already on it. */
export function gridOpenAnswers(state: Pick<FootballGridState, 'claims'>, samples: FootballGridCompletedPayload['samples']): Map<number, GridRecapPlayer[]> {
  const claimed = new Set(state.claims.map((claim) => claim.cellIndex));
  const used = new Set(state.claims.map((claim) => claim.footballPlayerId));
  const byCell = new Map<number, GridRecapPlayer[]>();
  for (const sample of samples) {
    if (claimed.has(sample.cellIndex)) continue;
    const players = sample.players.filter((player) => !used.has(player.playerId)).slice(0, 3);
    if (players.length > 0) byCell.set(sample.cellIndex, players);
  }
  return byCell;
}

export function MatchBoard({
  state,
  selfUserId,
  locale,
  selectedCell,
  onSelect,
  selectableCells = null,
  highlightCells = null,
  activeUserId,
  takeableCells = null,
  renderPortrait,
  openAnswers = null,
}: {
  state: FootballGridState;
  selfUserId: string;
  /** Same phone: whoever is to move picks cells, while colours stay with `selfUserId`. Defaults to `selfUserId`. */
  activeUserId?: string;
  /** Same phone with steals: claimed cells the player to move may still answer. */
  takeableCells?: number[] | null;
  locale: Locale;
  selectedCell: number | null;
  onSelect: (cell: number) => void;
  /** Training: only these open cells can be picked (they pulse); null = every open cell, as live. */
  selectableCells?: number[] | null;
  /** Training: the completed line, lit up before the results. */
  highlightCells?: number[] | null;
  /** Dev labs with invented players (no photos): draws a claim's face instead of the portrait image. */
  renderPortrait?: (claim: FootballGridClaimState) => ReactNode;
  /**
   * A finished board: footballers who would have counted, by square. They are written into the squares that stayed
   * open, `delayMs` after this is first given (the last ball has to land first).
   */
  openAnswers?: { byCell: ReadonlyMap<number, ReadonlyArray<GridRecapPlayer>>; delayMs: number } | null;
}) {
  const claims = useMemo(() => new Map(state.claims.map((claim) => [claim.cellIndex, claim])), [state.claims]);
  const isMyTurn = state.phase === 'turn' && state.currentPlayerUserId === (activeUserId ?? selfUserId) && !challengeOpen(state);
  return (
    <motion.div
      // Every board of a series builds in on its own: squares added to a board that already stands never leave "hidden" (half size).
      key={`${state.matchId}:${state.board.boardId}`}
      variants={BOARD_BUILD_CONTAINER}
      initial="hidden"
      // Held hidden while the loading overlay covers the screen; the switch to
      // the countdown phase reveals the board and fires the build-in stagger.
      animate={state.phase === 'handoff' || state.phase === 'loading' ? 'hidden' : 'visible'}
      data-grid-anchor="board"
      dir="ltr"
      className="grid grid-cols-4 gap-1.5 sm:gap-2"
    >
      <div className="min-h-[96px] sm:min-h-[104px]" />
      {state.board.columns.map((criterion) => <CriterionHeader key={criterion.id} criterion={criterion} locale={locale} axis="column" />)}
      {state.board.rows.flatMap((row, rowIndex) => [
        <CriterionHeader key={`row-${row.id}`} criterion={row} locale={locale} axis="row" />,
        ...state.board.columns.map((column, columnIndex) => {
          const cellIndex = rowIndex * 3 + columnIndex;
          const claim = claims.get(cellIndex);
          const name = claim && (claimedPlayerName([claim], claim.cellIndex, locale) ?? FOOTBALL_GRID_COPY[locale].claimed);
          const guided = selectableCells !== null && selectableCells.includes(cellIndex);
          const takeable = Boolean(claim) && Boolean(takeableCells?.includes(cellIndex));
          const selectable = isMyTurn && (!claim || takeable) && (selectableCells === null || guided);
          return (
            <motion.button
              key={`${row.id}-${column.id}`}
              variants={BOARD_BUILD_ITEM}
              type="button"
              disabled={!selectable}
              onClick={() => onSelect(cellIndex)}
              aria-label={`${localizedCriterionLabel(row, locale)} × ${localizedCriterionLabel(column, locale)}${name ? `: ${name}` : ''}`}
              title={name}
              data-grid-anchor={`cell-${cellIndex}`}
              className={cn(
                'relative aspect-square min-h-[96px] w-full overflow-hidden rounded-[18px] border-2 p-1 text-center transition-colors sm:min-h-[104px] sm:rounded-[20px]',
                guided && selectable && 'animate-pulse ring-4 ring-brand-yellow ring-offset-2 ring-offset-surface-page-alt',
                highlightCells?.includes(cellIndex) && 'ring-4 ring-brand-green shadow-[0_0_24px_rgba(56,182,14,0.6)]',
                claim && (claim.claimantUserId === selfUserId
                  ? 'border-brand-cyan bg-brand-cyan/20'
                  : 'border-brand-red-soft bg-brand-red-soft/15'),
                !claim && 'border-white/10 bg-white/[0.03]',
                selectable && !claim && 'cursor-pointer hover:border-brand-cyan/50 hover:bg-brand-cyan/[0.06]',
                selectable && takeable && 'cursor-pointer border-dashed',
                selectedCell === cellIndex && 'border-brand-cyan bg-brand-cyan/15',
                !selectable && !claim && 'opacity-60',
              )}
            >
              {claim ? <ClaimedCell claim={claim} isMine={claim.claimantUserId === selfUserId} claimedLabel={FOOTBALL_GRID_COPY[locale].claimed} displayName={name} portrait={renderPortrait?.(claim)} />
                : openAnswers?.byCell.get(cellIndex)?.length ? <RecapCell players={openAnswers.byCell.get(cellIndex)!} locale={locale} delayMs={openAnswers.delayMs} index={cellIndex} /> : (
                <span className="absolute inset-0 grid place-items-center font-poppins text-lg font-black text-white/15">·</span>
              )}
            </motion.button>
          );
        }),
      ])}
    </motion.div>
  );
}

/** The square holding the footballer an "already used" answer named; only the player who answered is told who. */
export function usedCellOf(state: FootballGridState, result: Pick<FootballGridCommandResultPayload, 'matchId' | 'outcome' | 'resolvedPlayerId'> | null): number | null {
  if (!result || result.matchId !== state.matchId || result.outcome !== 'already_used' || !result.resolvedPlayerId) return null;
  return state.claims.find((claim) => claim.footballPlayerId === result.resolvedPlayerId)?.cellIndex ?? null;
}

/** By the score itself: a tab that missed the handoff knows no opponent. */
export function rivalWins(series: Pick<FootballGridSeriesInfo, 'wins'>, selfUserId: string | null): number {
  return Object.entries(series.wins).find(([userId]) => userId !== selfUserId)?.[1] ?? 0;
}

export function gridFriendTarget(
  state: FootballGridState,
  opponent: OpponentInfo | null,
  selfId: string,
  allowed: boolean,
): string | undefined {
  if (!allowed || !opponent || opponent.isAiOpponent || opponent.id === selfId) return;
  if (state.phase !== 'terminal' || state.status === 'cancelled' || state.completionReason === 'loading_no_show'
      || state.completionReason === 'administrative_cancel') return;
  // Computer players included, like Auction: a button only people get would give them away.
  return state.players.find((player) => player.userId === opponent.id)?.userId;
}

/** Results hero — title, why-it-ended note, avatars and the claims/series score (shared with the training results). */
export function GridResultHero({
  copy,
  title,
  tone,
  note,
  selfName,
  selfCustomization,
  opponentName,
  opponentCustomization,
  friendTargetId,
  myScore,
  theirScore,
  scoreLabel,
  emotes,
  children,
}: {
  copy: FootballGridCopy;
  title: string;
  tone: 'win' | 'loss' | 'draw';
  note?: string | null;
  selfName: string;
  selfCustomization: Parameters<typeof AvatarDisplay>[0]['customization'];
  opponentName: string;
  opponentCustomization: Parameters<typeof AvatarDisplay>[0]['customization'];
  friendTargetId?: string;
  myScore: number;
  theirScore: number;
  /** What the score counts, when it is not the squares of one board. */
  scoreLabel?: string | null;
  emotes?: ComponentProps<typeof ResultSeats>['emotes'];
  /** What to do next, right under the players and before Add friend: on the first screen of a phone. */
  children?: ReactNode;
}) {
  return (
    <>
      <p className="text-xs font-black uppercase tracking-[0.22em] text-white/40">{copy.title}</p>
      <h1
        className={cn(
          'mt-2 font-poppins text-[length:min(2.5rem,var(--fit))] font-black uppercase leading-[1.3] tracking-[0] sm:text-[3rem]',
          tone === 'win' ? 'text-brand-green' : tone === 'draw' ? 'text-brand-yellow' : 'text-brand-red',
        )}
        style={fitTitle(title, '5rem')}
      >
        {title}
      </h1>
      {note && (
        <p className="mt-1 font-poppins text-sm font-semibold text-white/60">
          {note}
        </p>
      )}

      <ResultSeats
        seats={[{ name: selfName, avatar: selfCustomization }, { name: opponentName, avatar: opponentCustomization }]}
        me={0} rival={1} youLabel={selfName} outcome={tone} emotes={emotes}
        scores={[<AnimatedCounter key="self" from={0} to={myScore} delay={0.25} />, <AnimatedCounter key="other" from={0} to={theirScore} delay={0.25} />]}
      >
        {scoreLabel && <p className="mt-1.5 text-center text-xs font-bold text-white/70">{scoreLabel}</p>}
      </ResultSeats>
      {children}
      {friendTargetId && (
        <div className="mt-2 flex justify-end">
          <AddOpponentFriendButton opponentId={friendTargetId} opponentUsername={opponentName} />
        </div>
      )}
    </>
  );
}

/** How long the server keeps a rematch offer open (football-grid.repo.ts). */
const REMATCH_OFFER_MS = 30_000;

/** Play the same rival again, with the seconds left to say so. */
export function GridRematchOffer({ accepted, clock, copy, locale, onAccept, onDecline }: {
  accepted: boolean;
  clock: GridClock;
  copy: FootballGridCopy;
  locale: Locale;
  onAccept: () => void;
  onDecline: () => void;
}) {
  return (
    <div className="mx-auto my-5 max-w-md" data-grid-anchor="rematch">
      <Ticking clock={clock}>{(left) => (
        <>
          <button type="button" disabled={accepted || (clock.deadlineAt !== null && left <= 0)} onClick={onAccept} className="flex w-full items-center justify-center gap-3 rounded-2xl bg-brand-green px-6 py-4 font-black uppercase text-white transition-colors hover:bg-brand-green-deep disabled:opacity-60">
            <span>{accepted ? copy.waitingRematch : copy.rematch}</span>
            {clock.deadlineAt && <span className="tabular-nums text-white/80">{secondsShort(Math.ceil(left / 1_000), locale)}</span>}
          </button>
          {clock.deadlineAt && (
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
              <div className="h-full rounded-full bg-brand-yellow transition-[width] duration-100" style={{ width: `${Math.min(100, (left / REMATCH_OFFER_MS) * 100)}%` }} />
            </div>
          )}
        </>
      )}</Ticking>
      {!accepted && <button type="button" onClick={onDecline} className="mt-1 min-h-10 px-4 text-sm font-bold text-white/60 underline-offset-4 hover:text-white hover:underline">{copy.declineRematch}</button>}
    </div>
  );
}

/** Ranked-style animated reward chips (spring-in, rolling counter, shine). */
export function GridRewardChips({ xp, tp, coins }: { xp: number; tp: number; coins: number }) {
  if (xp <= 0 && tp <= 0 && coins <= 0) return null;
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {xp > 0 && <RewardChip amount={xp} delay={0.7} bg="#1CB0F6" suffix="XP" />}
      {tp > 0 && <RewardChip amount={tp} delay={0.9} bg="#58CC02" suffix="TP" />}
      {coins > 0 && <CoinRewardChip amount={coins} delay={1.1} />}
    </div>
  );
}

/**
 * What a finished match paid, each value under its own name. A value of nothing is still shown when the server said
 * why (a friend match, a daily limit, a forfeit): a silent missing chip read as a bug.
 */
export function GridRewards({ rewards, locale, showTp = true, showCoins = true }: {
  rewards: NonNullable<FootballGridCompletedPayload['rewards']>;
  locale: Locale;
  /** False once the match moved the player's rating: that panel shows it. */
  showTp?: boolean;
  showCoins?: boolean;
}) {
  const fb = GRID_FEEDBACK_COPY[locale];
  const reasonOf = (value: number, reason: string | undefined) => (value > 0 ? null : rewardReasonText(reason, fb));
  const entries = [
    { key: 'xp', label: fb.rewardXp, value: rewards.xp, why: reasonOf(rewards.xp, rewards.eligibilityReason), chip: <RewardChip amount={rewards.xp} delay={0.7} bg="#1CB0F6" suffix="XP" />, on: true },
    { key: 'tp', label: fb.rewardTp, value: rewards.tp ?? 0, why: reasonOf(rewards.tp ?? 0, rewards.tpEligibilityReason ?? rewards.eligibilityReason), chip: <RewardChip amount={rewards.tp ?? 0} delay={0.9} bg="#58CC02" suffix="TP" />, on: showTp },
    { key: 'coins', label: fb.rewardCoins, value: rewards.coins, why: reasonOf(rewards.coins, rewards.coinEligibilityReason), chip: <CoinRewardChip amount={rewards.coins} delay={1.1} />, on: showCoins },
  ].filter((entry) => entry.on && (entry.value > 0 || entry.why));
  if (entries.length === 0) return null;
  // One line per reason, naming everything it explains.
  const reasons = [...new Set(entries.flatMap((entry) => (entry.why ? [entry.why] : [])))]
    .map((why) => ({ why, labels: entries.filter((entry) => entry.why === why).map((entry) => entry.label) }));
  return (
    <div data-grid-anchor="rewards">
      <div className="flex flex-wrap items-start justify-center gap-x-3 gap-y-1">
        {entries.map((entry) => (
          <div key={entry.key} className="flex flex-col items-center">
            {entry.value > 0 ? entry.chip : (
              <span className="mt-4 inline-flex items-center rounded-full bg-white/10 px-4 py-1.5 font-poppins text-[17px] font-semibold tabular-nums leading-none text-white/55 sm:py-2 sm:text-[21px]">+0</span>
            )}
            <span className="mt-1.5 max-w-[9.5rem] text-center font-poppins text-[10px] font-bold uppercase leading-tight tracking-wide text-white/55">{entry.label}</span>
          </div>
        ))}
      </div>
      {reasons.length > 0 && (
        <ul className="mx-auto mt-3 max-w-sm space-y-1 text-center">
          {reasons.map((reason) => (
            <li key={reason.why} className="font-poppins text-xs font-semibold leading-snug text-white/60">
              <span className="font-black text-white/80">{reason.labels.join(', ')}{labelColon(locale)} </span>{reason.why}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ResultSampleGallery({
  samples,
  board,
  locale,
  title,
  body,
}: {
  samples: FootballGridCompletedPayload['samples'];
  board: FootballGridState['board'];
  locale: Locale;
  title: string;
  body: string;
}) {
  const shown = samples.slice(0, 3);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeSample = shown[Math.min(activeIndex, Math.max(0, shown.length - 1))];
  const labelFor = (criterion: FootballGridCriterionView) => (
    localizedCriterionLabel(criterion, locale)
  );

  const renderCard = (sample: (typeof shown)[number]) => {
    const row = board.rows[Math.floor(sample.cellIndex / 3)];
    const column = board.columns[sample.cellIndex % 3];
    return (
      <article
        key={sample.cellIndex}
        className="relative overflow-hidden rounded-[22px] border border-white/10 bg-gradient-to-b from-brand-blue to-brand-blue/75 p-3 shadow-[0_10px_28px_rgba(11,51,190,.3)]"
      >
        <div className="flex items-start gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-yellow font-poppins text-xs font-black text-black shadow-[0_6px_18px_rgba(255,229,0,.3)] sm:size-10">
            {sample.cellIndex + 1}
          </span>
          <p className="min-w-0 [overflow-wrap:anywhere] pt-0.5 font-poppins text-[11px] font-black uppercase leading-tight text-white/80 sm:text-xs">
            {row && column ? `${labelFor(row)} × ${labelFor(column)}` : `#${sample.cellIndex + 1}`}
          </p>
        </div>
        <div className="mt-3 space-y-2">
          {sample.players.slice(0, 3).map((answerItem) => (
            <div key={answerItem.playerId} className="flex min-w-0 items-center gap-2.5 rounded-[18px] bg-black/25 p-1.5 pr-2.5">
              <FootballGridPortrait
                source={answerItem.imageUrl ?? answerItem.imageAssetKey}
                playerId={answerItem.playerId}
                className="size-12 shrink-0 bg-surface-input shadow-[0_5px_16px_rgba(0,0,0,.3)] sm:size-14"
              />
              <span className="min-w-0 [overflow-wrap:anywhere] font-poppins text-[11px] font-bold leading-snug text-white/90 sm:text-xs">
                {answerItem.name}
              </span>
            </div>
          ))}
        </div>
      </article>
    );
  };

  return (
    <section className="mt-7 text-left">
      <div className="px-1">
        <h2 className="font-poppins text-sm font-black uppercase tracking-wide text-white/75">{title}</h2>
        <p className="mt-1 text-xs font-semibold text-white/35">{body}</p>
      </div>
      {/* Mobile: one card + segmented switcher (same pattern as the auction
          squad-pitch tabs) instead of three stacked cards. */}
      <div className="mt-4 sm:hidden">
        {shown.length > 1 && (
          <div className="mx-auto mb-3 flex max-w-[240px] rounded-full bg-white/[0.06] p-1">
            {shown.map((sample, index) => (
              <button
                key={sample.cellIndex}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-pressed={index === activeIndex}
                className={cn(
                  'min-w-0 flex-1 rounded-full px-2 py-1.5 font-poppins text-[11px] font-black uppercase transition-colors',
                  index === activeIndex ? 'bg-brand-yellow text-black' : 'text-white/60',
                )}
              >
                {sample.cellIndex + 1}
              </button>
            ))}
          </div>
        )}
        {activeSample && renderCard(activeSample)}
      </div>
      {/* Desktop: full 3-up grid. */}
      <div className="mt-4 hidden gap-3 sm:grid sm:grid-cols-3">
        {shown.map(renderCard)}
      </div>
    </section>
  );
}

/** Three dots that fade in sequence — the "opponent is thinking" pulse. */
function ThinkingDots() {
  return (
    <span aria-hidden className="ml-0.5 inline-flex gap-[3px]">
      {[0, 1, 2].map((index) => (
        <motion.span
          key={index}
          className="size-[3px] self-center rounded-full bg-current"
          animate={{ opacity: [0.25, 1, 0.25] }}
          transition={{ repeat: Infinity, duration: 1.2, delay: index * 0.18, ease: 'easeInOut' }}
        />
      ))}
    </span>
  );
}

/**
 * A refusal that ended the player's turn, or the clock doing so: said inside the answer sheet, where they were
 * looking, and not behind it.
 */
export interface GridVerdict {
  /** Changes with every verdict. */
  key: string;
  /** 'wrong' when the server did not say which kind of miss it was (an older server). */
  kind: 'unknown_name' | 'no_fit' | 'wrong' | 'already_used' | 'timeout';
  /** The square it was about; null when the time ran out with none picked (then there is no sheet to say it in). */
  cell: number | null;
  /** What was typed. */
  text: string;
  /** already_used: who it was (as this player reads names) and the square he is in. */
  usedName?: string | null;
  usedCell?: number | null;
  /** The refused attempt, once known: it can be reported as a missing answer straight from here. */
  attemptId?: string | null;
}

/** A short line about what just happened on the board (the rival skipped, ran out of time, tried somebody). */
export interface GridEvent { key: string; text: string; tone: 'info' | 'bad' }

/** A square named by its two clues, as the board reads: row × column. */
export function gridSquareName(board: FootballGridState['board'], cell: number, locale: Locale): string {
  const row = board.rows[Math.floor(cell / 3)];
  const column = board.columns[cell % 3];
  return row && column ? `${localizedCriterionLabel(row, locale)} × ${localizedCriterionLabel(column, locale)}` : '';
}

/** What a verdict says, in the reader's language. */
export function gridVerdictText(verdict: GridVerdict, board: FootballGridState['board'], locale: Locale): string {
  const copy = FOOTBALL_GRID_COPY[locale];
  const fb = GRID_FEEDBACK_COPY[locale];
  if (verdict.kind === 'timeout') return fb.timesUp;
  if (verdict.kind === 'unknown_name') return fb.unknownName;
  if (verdict.kind === 'no_fit') return fb.noFit;
  if (verdict.kind === 'already_used') {
    if (!verdict.usedName) return copy.alreadyUsed;
    const where = verdict.usedCell === null || verdict.usedCell === undefined ? '' : gridSquareName(board, verdict.usedCell, locale);
    return where ? fillFeedback(fb.usedWhere, { player: verdict.usedName, where }) : ALREADY_USED_NAME[locale](verdict.usedName);
  }
  return copy.wrong;
}

export function FootballGridTurnPanel({
  state,
  locale,
  isMyTurn,
  selectedCell,
  answer,
  onAnswerChange,
  onSubmit,
  pending = false,
  feedback,
  refusal = null,
  usedName = null,
  reportableAttempt,
  alreadyReported = false,
  onReport,
  onCancel,
  roster,
  sheetNotice,
  checkMessage,
  portalSheet = false,
  onPick,
  suggestionFacts = true,
  renderSuggestionPortrait,
  verdict = null,
  onVerdictClose,
  reportedAttemptIds,
  waiting = null,
  event = null,
  warning = null,
}: {
  state: FootballGridState;
  locale: Locale;
  isMyTurn: boolean;
  selectedCell: number | null;
  answer: string;
  onAnswerChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  pending?: boolean;
  feedback?: FootballGridCommandResultPayload['outcome'];
  /** The player's own answer that just ended their turn, and why it was refused: shown while the rival is to move. */
  refusal?: 'wrong' | 'already_used' | null;
  /** Who an "already used" answer named, when known. */
  usedName?: string | null;
  reportableAttempt?: string | null;
  alreadyReported?: boolean;
  onReport?: (attemptId: string) => void;
  onCancel?: () => void;
  /** Training: the names to suggest, instead of the server's. */
  roster?: GridTypeaheadPreparedPlayer[];
  /** Said inside the open sheet, where the player is looking (a name that could be several footballers). */
  sheetNotice?: string | null;
  checkMessage?: string;
  /** The panel sits in a blurred or scrolling box, which would hold the fixed sheet inside it: draw it on the page. */
  portalSheet?: boolean;
  /**
   * A tap on a suggestion answers at once with that footballer (the text and whom the line stood for). Without it a
   * tap only fills the box, as on the surfaces that still work that way.
   */
  onPick?: (text: string, player: GridTypeaheadPlayer) => void;
  /** False where a footballer's country, age and position would give a "Prove it" quiz away: namesakes keep their year of birth. */
  suggestionFacts?: boolean;
  /** Dev labs with invented footballers: the face drawn for a suggestion instead of a photo. */
  renderSuggestionPortrait?: (player: GridTypeaheadPlayer) => ReactNode;
  /** The refusal (or the clock) that just ended this player's turn: it holds the sheet open to say so. */
  verdict?: GridVerdict | null;
  onVerdictClose?: () => void;
  /** With `verdict`: attempts already reported as missing answers. */
  reportedAttemptIds?: readonly string[];
  /** Why nobody is to move, when it is not the rival thinking (the board coming in, a pause, a challenge). */
  waiting?: { text: string; mine?: boolean } | null;
  /** What just happened on the board, for a few seconds. */
  event?: GridEvent | null;
  /** Shown until it no longer holds: one more missed turn forfeits. */
  warning?: string | null;
}) {
  const copy = FOOTBALL_GRID_COPY[locale];
  const fb = GRID_FEEDBACK_COPY[locale];
  const alreadyUsed = usedName ? ALREADY_USED_NAME[locale](usedName) : copy.alreadyUsed;
  // The footballer, not his place in the list: names still arriving can move him.
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [suggestionsDismissed, setSuggestionsDismissed] = useState(false);
  const suggestions = useGridSuggestions(answer, locale, { enabled: !pending && !suggestionsDismissed && isMyTurn && selectedCell !== null, fixed: roster });
  const highlightIndex = highlighted === null ? -1 : suggestions.findIndex((suggestion) => suggestion.id === highlighted);
  const setHighlightIndex = (index: number) => setHighlighted(suggestions[index]?.id ?? null);

  // With `onPick` a tap answers: the line shows who he is (photo, country, year), so it is a decision and not a guess
  // at a bare name. Without it the tap fills the box and the player still presses submit.
  const pickSuggestion = (index: number) => {
    const suggestion = suggestions[index];
    if (!suggestion) return;
    const text = localizedPlayerName(locale, suggestion.nameEn, suggestion);
    setHighlightIndex(-1);
    onAnswerChange(text);
    if (onPick) {
      if (!pending) onPick(text, suggestion);
      return;
    }
    setSuggestionsDismissed(true);
  };

  const handleAnswerChange = (value: string) => {
    setSuggestionsDismissed(false);
    setHighlightIndex(-1);
    onAnswerChange(value);
  };

  const handleAnswerKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    // Composition keys belong to the keyboard's candidate list, even
    // when WebKit exposes only the legacy IME key code.
    if (composingAnswer(event)) {
      if (event.key === 'Enter') event.preventDefault();
      return;
    }
    if (isAndroidSend(event)) {
      event.preventDefault();
      if (highlightIndex >= 0 && suggestions[highlightIndex]) pickSuggestion(highlightIndex);
      else if (!pending && answer.trim()) event.currentTarget.form?.requestSubmit();
      return;
    }
    if (suggestions.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightIndex((highlightIndex + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightIndex(highlightIndex <= 0 ? suggestions.length - 1 : highlightIndex - 1);
    } else if (event.key === 'Enter' && highlightIndex >= 0) {
      event.preventDefault();
      pickSuggestion(highlightIndex);
    } else if (event.key === 'Escape') {
      event.preventDefault(); // consumed here: the sheet (and the training's skip) must not also react
      setSuggestionsDismissed(true);
      setHighlightIndex(-1);
    }
  };
  // A verdict is about the square that was answered, also once the turn (and with it the selection) has moved on.
  const answering = isMyTurn && selectedCell !== null;
  const verdictShown = !answering && verdict && verdict.cell !== null ? verdict : null;
  const sheetCell = answering ? selectedCell : verdictShown?.cell ?? null;
  const selectedRow = sheetCell === null ? null : state.board.rows[Math.floor(sheetCell / 3)];
  const selectedColumn = sheetCell === null ? null : state.board.columns[sheetCell % 3];
  const cellPicked = answering && Boolean(selectedRow) && Boolean(selectedColumn);
  const sheetOpen = (cellPicked || verdictShown !== null) && Boolean(selectedRow) && Boolean(selectedColumn);
  // The form no longer remounts per cell, so refocus the box on every pick.
  const answerInputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (!isMyTurn || !cellPicked) return;
    answerInputRef.current?.focus();
  }, [cellPicked, isMyTurn, selectedCell]);
  // iOS lays fixed elements against the layout viewport, so the on-screen
  // keyboard would cover the sheet's buttons; track the visual viewport instead.
  const [visualBox, setVisualBox] = useState<{top:number;height:number} | null>(null);
  useEffect(() => {
    const viewport = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!viewport || !sheetOpen) return;
    const update = () => setVisualBox({top:viewport.offsetTop, height:viewport.height});
    const frame = window.requestAnimationFrame(update);
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      window.cancelAnimationFrame(frame);
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
      setVisualBox(null);
    };
  }, [sheetOpen]);

  const criterionLabel = (criterion: FootballGridCriterionView) => (
    localizedCriterionLabel(criterion, locale)
  );
  // Everything the sheet has to say sits right under the field: a name that needs more, an answer that was not
  // decided, or how a tap works.
  const ambiguous = feedback === 'ambiguous' && cellPicked && !pending;
  const fieldNote = sheetNotice ? { text: sheetNotice, tone: 'warn' as const }
    : ambiguous ? { text: suggestions.length > 0 || !onPick ? fb.beSpecific : copy.ambiguous, tone: 'warn' as const }
      : onPick && suggestions.length > 0 ? { text: fb.tapToAnswer, tone: 'hint' as const } : null;
  const verdictReportable = verdictShown && verdictShown.kind !== 'already_used' && verdictShown.kind !== 'timeout' ? verdictShown.attemptId ?? null : null;
  const verdictReported = Boolean(verdictReportable && reportedAttemptIds?.includes(verdictReportable));

  const sheet = (
      <AnimatePresence>
        {sheetOpen && selectedRow && selectedColumn && (
          <motion.div
            key="answer-sheet"
            // The refusal leaves the wall in view (the ball is on its way back out): low on every screen, barely dimmed.
            className={cn('fixed inset-x-0 top-0 z-[100] flex items-end justify-center', verdictShown ? 'sm:pb-6' : 'sm:items-center')}
            style={visualBox ?? {bottom:0}}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onKeyDown={(event) => {
              // Escape closes the sheet once the suggestion list is already gone.
              if (composingAnswer(event)) return;
              if (event.key === 'Escape' && (verdictShown || suggestions.length === 0)) { event.preventDefault(); (verdictShown ? onVerdictClose : onCancel)?.(); }
            }}
          >
            <button type="button" aria-label={verdictShown ? fb.gotIt : copy.cancelPick} onClick={verdictShown ? onVerdictClose : onCancel}
              className={cn('absolute inset-0 transition-colors duration-300', verdictShown ? 'bg-black/15' : 'bg-black/60 backdrop-blur-[2px]')} />
            <motion.form
              role="dialog"
              aria-modal="true"
              data-grid-anchor="answer-sheet"
              data-grid-verdict={verdictShown?.kind}
              onSubmit={(event) => { if (!cellPicked) { event.preventDefault(); return; } onSubmit(event); }}
              initial={{ y: 48, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 48, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              className={cn(
                'relative max-h-full overflow-y-auto w-full max-w-md rounded-t-3xl border-t-2 bg-surface-card px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-4 shadow-2xl shadow-black/50 sm:rounded-3xl sm:border-2 sm:pb-4',
                verdictShown ? (verdictShown.kind === 'timeout' ? 'border-brand-yellow/70' : 'border-brand-red/70') : ambiguous ? 'border-brand-yellow/60' : 'border-white/15',
              )}
            >
              {checkMessage && !verdictShown && <CheckStatus message={checkMessage} />}
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
              {/* Both criteria in full: logo on a light chip, label wrapping to two lines. */}
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                {[selectedRow, selectedColumn].map((criterion, index) => (
                  <Fragment key={`${index === 0 ? 'row' : 'col'}-${criterion.id}`}>
                    {index === 1 && <span className="font-poppins text-lg font-black text-white/40">×</span>}
                    <div className="flex min-w-0 flex-col items-center gap-1.5 text-center">
                      <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/90 p-1.5">
                        <CriterionAsset criterion={criterion} className="size-full text-surface-card ring-0" />
                      </div>
                      <span className="break-words font-poppins text-[11px] font-black uppercase leading-tight text-white [overflow-wrap:anywhere]">
                        {criterionLabel(criterion)}
                      </span>
                    </div>
                  </Fragment>
                ))}
              </div>
              {verdictShown ? (
                <div role="alert" data-grid-anchor="sheet-verdict">
                  {/* The field as it was left, where the eye already is: what was typed, and what became of it. */}
                  <div className={cn('mt-3 flex min-h-12 items-center gap-2.5 rounded-xl px-3 py-2', verdictShown.kind === 'timeout' ? 'bg-brand-yellow/15' : 'bg-brand-red/15')}>
                    <span className={cn('grid size-7 shrink-0 place-items-center rounded-full', verdictShown.kind === 'timeout' ? 'bg-brand-yellow text-black' : 'bg-brand-red text-white')}>
                      {verdictShown.kind === 'timeout' ? <Clock3 className="size-4" aria-hidden="true" /> : <X className="size-4" strokeWidth={3} aria-hidden="true" />}
                    </span>
                    <span dir="auto" className={cn(
                      'min-w-0 flex-1 text-base font-bold [overflow-wrap:anywhere]',
                      verdictShown.kind === 'timeout' ? 'text-white' : 'text-white/75 line-through decoration-brand-red-soft decoration-2',
                      !verdictShown.text && 'font-poppins text-sm font-black uppercase tracking-wide no-underline',
                    )}>
                      {verdictShown.text || (verdictShown.kind === 'timeout' ? fb.timesUp : '—')}
                    </span>
                  </div>
                  <p className={cn('mt-2.5 text-center font-poppins text-sm font-bold leading-snug', verdictShown.kind === 'timeout' ? 'text-brand-yellow' : 'text-brand-red-soft')}>
                    {gridVerdictText(verdictShown, state.board, locale)}
                  </p>
                  {verdictShown.kind === 'timeout' && verdictShown.text && (
                    <p className="mt-1 text-center font-poppins text-[11px] font-semibold text-white/55">{fb.timesUpKept}</p>
                  )}
                  <div className="mt-3 flex gap-2">
                    {verdictReportable && onReport && (
                      <button
                        type="button"
                        disabled={verdictReported}
                        onClick={() => onReport(verdictReportable)}
                        data-grid-anchor="sheet-report"
                        className="h-12 flex-[1.4] rounded-xl border-2 border-white/15 px-2 font-poppins text-[11px] font-black uppercase leading-tight tracking-wide text-white/80 hover:bg-white/5 disabled:border-transparent disabled:text-brand-green-light"
                      >
                        {verdictReported ? copy.reported : copy.report}
                      </button>
                    )}
                    <button type="button" autoFocus onClick={onVerdictClose}
                      className="h-12 flex-1 rounded-xl bg-brand-blue font-poppins text-xs font-black uppercase tracking-wide text-white hover:brightness-110">
                      {fb.gotIt}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <input
                    ref={answerInputRef}
                    data-grid-anchor="answer-input"
                    autoFocus
                    value={answer}
                    onChange={(event) => handleAnswerChange(event.target.value)}
                    onKeyDown={handleAnswerKeyDown}
                    placeholder={copy.answerPlaceholder}
                    maxLength={100}
                    {...answerInputProps}
                    role="combobox"
                    aria-expanded={suggestions.length > 0}
                    aria-controls="grid-typeahead-listbox"
                    aria-describedby={fieldNote ? 'grid-answer-note' : undefined}
                    className={cn('mt-3 h-12 w-full rounded-xl border-none bg-brand-blue px-3 text-base font-bold text-white outline-none placeholder:text-white/60', ambiguous && 'ring-2 ring-brand-yellow')}
                    style={locale === 'ar' ? { textAlign: 'right' } : undefined}
                  />
                  {fieldNote && (
                    <p id="grid-answer-note" role={fieldNote.tone === 'warn' ? 'alert' : undefined} data-grid-anchor="sheet-notice"
                      className={cn('mt-2 flex items-start justify-center gap-1.5 text-center font-poppins text-xs leading-snug', fieldNote.tone === 'warn' ? 'font-bold text-brand-yellow' : 'font-semibold text-white/45')}>
                      {fieldNote.tone === 'warn' && <AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden="true" />}
                      <span>{fieldNote.text}</span>
                    </p>
                  )}
                  <ul
                    id="grid-typeahead-listbox"
                    role="listbox"
                    className={cn('mt-2 max-h-[min(19rem,34dvh)] overflow-y-auto rounded-xl bg-white/[0.04]', suggestions.length === 0 && 'hidden')}
                  >
                    {suggestions.map((suggestion, index) => (
                      <li key={suggestion.id} role="option" aria-selected={index === highlightIndex} className="border-b border-white/5 last:border-b-0">
                        <button
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => pickSuggestion(index)}
                          // Where a pick answers at once, only the arrow keys choose what Enter sends: a list that opens under
                          // a resting mouse must not.
                          onMouseEnter={onPick ? undefined : () => setHighlightIndex(index)}
                          data-grid-anchor="suggestion"
                          className="block w-full"
                        >
                          <GridSuggestionRow player={suggestion} locale={locale} active={index === highlightIndex} facts={suggestionFacts} portrait={renderSuggestionPortrait?.(suggestion)} />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={onCancel}
                      className="h-12 flex-1 rounded-xl border-2 border-white/15 font-poppins text-xs font-black uppercase tracking-wide text-white/80 hover:bg-white/5"
                    >
                      {copy.cancelPick}
                    </button>
                      <button
                        type="submit"
                        data-grid-anchor="submit"
                        disabled={!answer.trim() || pending}
                        className="h-12 flex-[1.4] rounded-xl bg-brand-green font-poppins text-xs font-black uppercase tracking-wide text-white transition-colors hover:bg-brand-green-deep disabled:opacity-50"
                      >
                        {pending ? <LoaderCircle className="mx-auto size-5 animate-spin" /> : copy.submit}
                      </button>
                  </div>
                </>
              )}
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
  );
  // A verdict that has its sheet is said there; without one (the clock ran out with no square picked) it is said here.
  const verdictLine = verdict && !verdictShown && !answering ? gridVerdictText(verdict, state.board, locale) : null;
  return (
    <div className="mt-3 flex-1">
      {warning && (
        <p role="alert" data-grid-anchor="idle-warning" className="mb-2 flex items-center justify-center gap-2 rounded-2xl border-2 border-brand-red bg-brand-red/15 px-3 py-2.5 text-center font-poppins text-xs font-black leading-snug text-white">
          <AlertTriangle className="size-4 shrink-0 text-brand-red-soft" aria-hidden="true" />
          <span>{warning}</span>
        </p>
      )}
      <AnimatePresence>
        {event && (
          <motion.p
            key={event.key}
            role="status"
            data-grid-anchor="turn-event"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={cn('mb-2 rounded-full px-4 py-1.5 text-center font-poppins text-xs font-black', event.tone === 'bad' ? 'bg-brand-red-soft/15 text-brand-red-soft' : 'bg-white/10 text-white/80')}
          >
            <span dir="auto">{event.text}</span>
          </motion.p>
        )}
      </AnimatePresence>
      <AnimatePresence mode="wait">
        {!isMyTurn ? (
          <motion.div
            key="opponent-turn"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            // Gone at once when the turn comes back: a fade here kept "Opponent is thinking" up under "Your turn".
            exit={{ opacity: 0, transition: { duration: 0 } }}
            className={cn('rounded-2xl border-2 p-3 text-center', waiting ? (waiting.mine ? 'border-brand-yellow/40 bg-brand-yellow/[0.08]' : 'border-white/15 bg-white/[0.04]') : 'border-brand-red-soft/30 bg-brand-red-soft/[0.06]')}
          >
            {waiting ? (
              <span data-grid-anchor="turn-status" className={cn('font-poppins text-sm font-black uppercase tracking-wide', waiting.mine ? 'text-brand-yellow' : 'text-white/75')}>{waiting.text}</span>
            ) : (
              <span data-grid-anchor="turn-status" className="inline-flex items-baseline font-poppins text-sm font-black uppercase tracking-wide text-brand-red-soft">
                <span aria-hidden>{copy.opponentThinking.replace(/[….]+$/, '')}</span>
                <ThinkingDots />
                <span className="sr-only">{copy.opponentThinking}</span>
              </span>
            )}
            {/* Why the player's own answer was refused: the turn has already passed, so it is said here too. */}
            {refusal && !verdict && (
              <p role="status" data-grid-refusal={refusal} className={cn('mt-1.5 font-poppins text-xs font-bold normal-case', refusal === 'already_used' ? 'text-brand-yellow' : 'text-white/70')}>
                {refusal === 'already_used' ? alreadyUsed : copy.wrong}
              </p>
            )}
            {verdictLine && (
              <p role="status" data-grid-refusal={verdict?.kind} className={cn('mt-1.5 font-poppins text-xs font-bold normal-case', verdict?.kind === 'timeout' || verdict?.kind === 'already_used' ? 'text-brand-yellow' : 'text-white/70')}>
                {verdictLine}
              </p>
            )}
          </motion.div>
        ) : (
          <motion.div key="my-turn" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center">
            {!cellPicked && (
              <p className="font-poppins text-[11px] font-bold uppercase tracking-wide text-white/60">{copy.tapCellHint}</p>
            )}
            <div className="mt-2 min-h-4 font-poppins text-[11px] font-bold">
              {feedback === 'correct' && <span className="text-brand-green-light"><Check className="mr-1 inline size-3.5" />{copy.correct}</span>}
              {feedback === 'wrong' && <span className="text-brand-red-soft">{copy.wrong}</span>}
              {/* With the sheet open the same thing is said inside it, next to the field. */}
              {feedback === 'ambiguous' && !cellPicked && <span className="text-brand-yellow">{copy.ambiguous}</span>}
              {feedback === 'already_used' && <span className="text-brand-red-soft">{alreadyUsed}</span>}
            </div>
            {reportableAttempt && feedback !== 'correct' && feedback !== 'pass' && !feedback?.startsWith('draw_') && onReport && (
              <button
                type="button"
                disabled={alreadyReported}
                onClick={() => onReport(reportableAttempt)}
                className="mt-1 w-full text-center font-poppins text-[10px] font-bold text-white/40 underline decoration-white/20 underline-offset-4 disabled:no-underline"
              >
                {alreadyReported ? copy.reported : copy.report}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {checkMessage && !(isMyTurn && cellPicked) && <CheckStatus message={checkMessage} />}
      {/* Player search sheet — slides up from the bottom once a cell is picked
          (Tiki-Taka-Toe style): criteria recap, search box, inline suggestions,
          cancel + submit. Closes when the turn resolves or the player cancels. */}
      {portalSheet ? createPortal(sheet, document.body) : sheet}
    </div>
  );
}

/** The answers this player had refused on this board: each can be reported as a missing answer until the board ends. */
export function GridRefusedAnswers({ refused, reportedAttemptIds, locale, onReport }: {
  refused: ReadonlyArray<{ attemptId: string; text: string }>;
  reportedAttemptIds: readonly string[];
  locale: Locale;
  onReport: (attemptId: string) => void;
}) {
  const copy = FOOTBALL_GRID_COPY[locale];
  if (refused.length === 0) return null;
  return (
    <ul className="mt-2 space-y-1" data-grid-anchor="refused-answers">
      {refused.slice(-3).reverse().map((entry) => {
        const reported = reportedAttemptIds.includes(entry.attemptId);
        return (
          <li key={entry.attemptId} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.04] px-3 py-1.5">
            <span dir="auto" className="min-w-0 truncate font-poppins text-[11px] font-bold text-white/55 line-through decoration-white/30">{entry.text}</span>
            <button type="button" disabled={reported} onClick={() => onReport(entry.attemptId)}
              className="shrink-0 font-poppins text-[11px] font-bold text-brand-blue-light underline decoration-brand-blue-light/40 underline-offset-4 disabled:text-brand-green-light disabled:no-underline">
              {reported ? copy.reported : copy.report}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

const RULE_FAMILY_COPY = {
  club: 'famClub', country: 'famCountry', league: 'famLeague', manager: 'famManager',
  teammate: 'famTeammate', trophy_award: 'famTrophy', wildcard: 'famWildcard',
} as const satisfies Record<FootballGridCriterionView['family'], keyof FootballGridCopy>;

/** The answer rules for the kinds of clue on this board, one line per kind, folded away until asked for. */
export function GridRulesPanel({ board, locale }: { board: FootballGridState['board']; locale: Locale }) {
  const copy = FOOTBALL_GRID_COPY[locale];
  const rules = useMemo(() => {
    const seen = new Set<string>();
    return [...board.rows, ...board.columns].flatMap((criterion) => {
      const text = criterionExplanation(criterion, locale);
      if (!text || seen.has(text)) return [];
      seen.add(text);
      return [{ id: criterion.id, family: copy[RULE_FAMILY_COPY[criterion.family]], text }];
    });
  }, [board, copy, locale]);
  if (rules.length === 0) return null;
  return (
    <details className="group mt-4 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left" data-grid-anchor="rules">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-poppins text-xs font-black uppercase tracking-wide text-white/70 [&::-webkit-details-marker]:hidden">
        {copy.rulesTitle}
        <span aria-hidden="true" className="text-base leading-none text-white/40 transition-transform group-open:rotate-45">+</span>
      </summary>
      <ul className="mt-3 space-y-2.5" lang={locale}>
        {rules.map((rule) => (
          <li key={rule.id} className="border-l-2 border-white/15 pl-3 text-[13px] leading-relaxed text-white/75">
            <span className="font-bold text-white">{rule.family}{labelColon(locale)} </span>{rule.text}
          </li>
        ))}
        <li className="border-l-2 border-white/15 pl-3 text-[13px] leading-relaxed text-white/60">{BOTH_CLUES_EXPLANATION[locale]}</li>
        <li className="border-l-2 border-white/15 pl-3 text-[13px] leading-relaxed text-white/60">{ONCE_PER_BOARD_EXPLANATION[locale]}</li>
      </ul>
    </details>
  );
}

export function SearchScreen({
  playerName,
  avatar,
  customization,
  status,
  opponent,
  countdownSeconds = null,
  queuedAt = null,
  onCancel,
  copy,
}: {
  playerName: string;
  avatar: string;
  customization?: Parameters<typeof AvatarDisplay>[0]['customization'] | null;
  status: 'idle' | 'searching' | 'pairing' | 'matched';
  opponent?: OpponentInfo | null;
  /** Kickoff countdown (seconds). When set, replaces the mini-grid animation — ranked-showdown style. */
  countdownSeconds?: number | null;
  /** Server queue time; a restored/reloaded search resumes its clock instead of restarting at 0:00. */
  queuedAt?: string | null;
  onCancel: () => void;
  copy: FootballGridCopy;
}) {
  const paired = status === 'pairing' || status === 'matched';
  // Elapsed search clock (ranked/auction parity): starts when the search
  // screen mounts, freezes once an opponent is locked in.
  // Stamped inside the effect: Date.now() during render is impure (and lints).
  const searchStartRef = useRef<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  useEffect(() => {
    if (opponent || paired) return;
    const queuedAtMs = queuedAt ? Date.parse(queuedAt) : Number.NaN;
    searchStartRef.current ??= Number.isFinite(queuedAtMs) ? Math.min(queuedAtMs, Date.now()) : Date.now();
    const interval = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - (searchStartRef.current ?? Date.now())) / 1000));
    }, 500);
    return () => window.clearInterval(interval);
  }, [opponent, paired, queuedAt]);
  const elapsedLabel = `${Math.floor(elapsedSeconds / 60)}:${String(elapsedSeconds % 60).padStart(2, '0')}`;
  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-surface-page-alt bg-cover bg-center bg-no-repeat px-5 py-10 text-white" style={GRID_BACKGROUND_STYLE}>
      <HomeStadiumBackdrop />
      <div className="relative z-10 w-full max-w-4xl text-center">
        <h1 className="text-3xl font-black uppercase tracking-tight sm:text-5xl">{opponent || status === 'pairing' ? copy.ready : copy.searching}</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/55 sm:text-base">{opponent ? copy.getReady : status === 'pairing' ? copy.matching : copy.searchingBody}</p>
        {!opponent && !paired && (
          <p className="mt-2 font-poppins text-lg font-black tabular-nums text-white/70">{elapsedLabel}</p>
        )}

        <div className="my-8 sm:my-10">
          <SearchStage
            scene={tttScene}
            me={{ name: playerName, customization: customization ?? { base: avatar } }}
            opponent={opponent ? { name: opponent.username, customization: opponent.avatarCustomization ?? { base: opponent.avatarUrl ?? undefined } } : null}
            found={Boolean(opponent)}
            countdown={countdownSeconds}
            waitingLabel={copy.searchingBody}
          />
        </div>

        {!opponent && (
          <button type="button" onClick={onCancel} className="rounded-2xl border border-white/15 px-6 py-3 text-sm font-bold text-white/70 transition hover:bg-white/5 hover:text-white">
            {copy.cancel}
          </button>
        )}
      </div>
    </main>
  );
}

export function FootballGridNoticeScreen({
  kind,
  title,
  body,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}: {
  kind: 'auth' | 'unavailable' | 'loading';
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}) {
  const Icon = kind === 'auth' ? UserRoundSearch : kind === 'loading' ? LoaderCircle : AlertTriangle;
  return (
    <main className="grid min-h-dvh place-items-center bg-surface-page-alt bg-cover bg-center bg-no-repeat px-5 text-center text-white" style={GRID_BACKGROUND_STYLE}>
      <div className="w-full max-w-md rounded-[32px] border border-white/10 bg-white/5 p-8 shadow-[0_24px_90px_rgba(0,0,0,.28)]">
        <Icon className={cn('mx-auto mb-4 size-14', kind === 'loading' ? 'animate-spin text-brand-blue-light' : 'text-brand-yellow')} />
        <h1 className="text-2xl font-black uppercase leading-tight">{title}</h1>
        {body && <p className="mt-3 text-sm leading-relaxed text-white/55">{body}</p>}
        {actionLabel && onAction && (
          <button type="button" onClick={onAction} className="mt-6 w-full rounded-2xl bg-brand-blue px-5 py-4 font-black uppercase text-white">
            {actionLabel}
          </button>
        )}
        {secondaryLabel && onSecondary && (
          <button type="button" onClick={onSecondary} className="mt-3 w-full rounded-2xl border border-white/15 px-5 py-3.5 font-bold text-white/70">
            {secondaryLabel}
          </button>
        )}
      </div>
    </main>
  );
}

/**
 * What an error on this flow says to the player. The server's own text is English and written for logs: the code
 * decides, and anything unknown reads as a plain "try again".
 */
export function gridErrorText(error: { code?: string; meta?: Record<string, unknown> } | null | undefined, locale: Locale): string | null {
  if (!error) return null;
  const fb = GRID_FEEDBACK_COPY[locale];
  const copy = FOOTBALL_GRID_COPY[locale];
  const gridCode = typeof error.meta?.gridCode === 'string' ? error.meta.gridCode : null;
  switch (gridCode ?? error.code) {
    case 'GRID_BOT_UNAVAILABLE': return fb.errNoOpponent;
    case 'GRID_RATE_LIMITED': return fb.errRateLimited;
    case 'GRID_SEARCH_BUSY': return fb.errBusy;
    case 'GRID_SEARCH_REFUSED': return fb.errElsewhere;
    case 'GRID_UNAVAILABLE':
    case 'GRID_QUEUE_UNAVAILABLE': return copy.unavailableBody;
    case 'LATE_COMMAND': return fb.errTooLate;
    case 'STALE_STATE':
    case 'INVALID_STATE':
    case 'NOT_YOUR_TURN':
    case 'CELL_OCCUPIED':
    case 'COMMAND_IN_PROGRESS':
    case 'CHALLENGE_PENDING': return fb.errBoardChanged;
    case 'DRAW_OFFER_LOCKED': return copy.drawLocked;
    case 'ATTEMPT_NOT_REPORTABLE': return fb.errNotReportable;
    default: return fb.errGeneric;
  }
}

export function PhaseOverlay({ state, remaining, copy, selfDisconnected = false, starts = null }: {
  state: FootballGridState; remaining: number; copy: FootballGridCopy; selfDisconnected?: boolean;
  /** While the board comes in: whose move the first one is ("You start" / "{name} starts"). */
  starts?: { text: string; mine: boolean } | null;
}) {
  if (state.phase === 'turn' || state.phase === 'terminal') return null;
  const isPaused = state.phase === 'paused';
  const isInterrupted = state.phase === 'service_interruption';
  // A pause always means someone lost presence. If OUR transport is degraded,
  // we are (or may be) the absent one — otherwise it is the opponent, and the
  // grace copy tells the waiting player they win on timeout (ranked parity).
  const pausedTitle = selfDisconnected ? copy.selfDisconnected : copy.opponentDisconnected;
  const pausedBody = selfDisconnected ? copy.selfDisconnectedBody : copy.opponentDisconnectedBody;
  const title = isInterrupted ? copy.interrupted : isPaused ? pausedTitle : state.phase === 'countdown' ? copy.getReady : state.phase === 'handoff' ? copy.ready : copy.loading;
  const body = isInterrupted ? copy.interruptedBody : isPaused ? pausedBody : null;
  // Paused matches carry a hard reconnect deadline — show it ticking down so the
  // waiting player knows how long the match can stay frozen (parity with ranked).
  const pausedSeconds = isPaused ? Math.max(0, Math.ceil(remaining / 1_000)) : null;

  // Paused / interrupted use the ranked "waiting for ready" card treatment,
  // tinted with the mode's own accent (the Tic Tac Toe card colour on /play).
  if (isPaused || isInterrupted) {
    return (
      <div className="absolute inset-0 z-30 grid place-items-center bg-surface-page-alt/55 px-6 text-center backdrop-blur-[1.5px]">
        <motion.div
          initial={{ y: 12, scale: 0.98, opacity: 0 }}
          animate={{ y: 0, scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 280, damping: 25 }}
          className="relative flex w-full max-w-sm flex-col items-center overflow-hidden rounded-[20px] px-6 py-7 shadow-2xl sm:px-7"
          style={{ backgroundColor: GRID_ACCENT }}
        >
          <div className="font-poppins text-[11px] font-black uppercase leading-tight tracking-[0.2em] text-white/70">
            {copy.title}
          </div>
          <div className="mt-2 max-w-[18rem] text-balance font-poppins text-2xl font-black uppercase leading-tight text-white">
            {title}
          </div>
          <div className="mt-5 flex size-20 items-center justify-center rounded-full border border-white/20 bg-black/15">
            {isInterrupted ? (
              <AlertTriangle className="size-9 text-white" />
            ) : (
              <span className="font-poppins text-3xl font-black tabular-nums text-white">{pausedSeconds}</span>
            )}
          </div>
          {!isInterrupted && (
            <div className="mt-3 font-poppins text-[10px] font-black uppercase tracking-[0.18em] text-white/70">
              {copy.reconnectWindow}
            </div>
          )}
          {body && (
            <div className="mt-4 max-w-[17rem] text-balance font-poppins text-sm font-semibold leading-snug text-white/85">
              {body}
            </div>
          )}
        </motion.div>
      </div>
    );
  }

  // Countdown: keep the board VISIBLE — it is assembling underneath (the
  // build-in stagger) — and float the get-ready banner above it instead of
  // blurring everything out.
  if (state.phase === 'countdown') {
    return (
      <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 z-30 flex justify-center">
        <motion.div
          initial={{ y: -16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          className="flex items-center gap-3 rounded-2xl bg-black/60 px-5 py-2.5 shadow-xl shadow-black/30 backdrop-blur-sm"
        >
          <span className="flex flex-col text-start">
            <span className={cn('font-poppins font-black uppercase tracking-wide', starts ? 'text-[10px] text-white/60' : 'text-sm text-white')}>{title}</span>
            {starts && <span data-grid-anchor="starts" dir="auto" className={cn('font-poppins text-base font-black uppercase leading-tight', starts.mine ? 'text-brand-yellow' : 'text-white')}>{starts.text}</span>}
          </span>
          <span className="font-poppins text-2xl font-black tabular-nums text-brand-yellow">{Math.max(1, Math.ceil(remaining / 1_000))}</span>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-30 grid place-items-center bg-surface-page-alt/85 px-6 text-center backdrop-blur-md">
      <div>
        <LoaderCircle className="mx-auto mb-4 size-12 animate-spin text-brand-blue-light" />
        <h2 className="text-2xl font-black uppercase text-white">{title}</h2>
      </div>
    </div>
  );
}

export function completionTitle(
  reason: FootballGridCompletionReason | null,
  won: boolean,
  draw: boolean,
  copy: FootballGridCopy,
  series?: FootballGridSeriesInfo | null,
  selfUserId?: string | null,
) {
  if (reason === 'administrative_cancel') return copy.interrupted;
  if (series?.finished && series.format !== 'single') {
    if (!series.winnerUserId) return copy.seriesDraw;
    return series.winnerUserId === selfUserId ? copy.seriesWin : copy.seriesLoss;
  }
  if (draw) return copy.resultDraw;
  return won ? copy.resultWin : copy.resultLoss;
}

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
}

// Why the match ended, when it didn't play out on the board (ranked parity:
// a forfeit/disconnect win should never look like an earned 0:0).
export function completionNote(reason: FootballGridCompletionReason | null, won: boolean, draw: boolean, copy: FootballGridCopy) {
  switch (reason) {
    case 'forfeit':
      return won ? copy.noteOpponentLeft : copy.noteYouLeft;
    case 'disconnect_timeout':
      return won ? copy.noteOpponentDisconnected : copy.noteYouDisconnected;
    case 'no_action_timeouts':
      return won ? copy.noteOpponentIdle : copy.noteYouIdle;
    case 'board_dead':
      return copy.noteBoardDead;
    case 'draw_agreed':
      return copy.noteDrawAgreed;
    case 'board_full':
      return GRID_FEEDBACK_COPY[localeOfCopy(copy)].noteBoardFull;
    case 'turn_limit':
      return GRID_FEEDBACK_COPY[localeOfCopy(copy)].noteTurnLimit;
    case 'loading_no_show':
      // No winner means neither side was credited; blaming "you" would be wrong
      // for the player who did join in time.
      if (draw) return copy.noteNoShow;
      return won ? copy.noteOpponentNoShow : copy.noteYouNoShow;
    case 'simultaneous_disconnect':
      return copy.noteBothDisconnected;
    default:
      return null;
  }
}

/** Under a series result, a note about how one board ended says it is about the last board. */
export function resultNote(state: Pick<FootballGridState, 'completionReason'>, won: boolean, draw: boolean, copy: FootballGridCopy, locale: Locale, series: boolean) {
  const note = completionNote(state.completionReason, won, draw, copy);
  if (!note || !series || !['board_dead', 'draw_agreed', 'board_full', 'turn_limit'].includes(state.completionReason ?? '')) return note;
  return `${GRID_REVIEW_COPY[locale].lastBoard}${labelColon(locale)} ${note}`;
}

export function FootballGridFlowScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale, t } = useLocale();
  const copy = FOOTBALL_GRID_COPY[locale];
  const fb = GRID_FEEDBACK_COPY[locale];
  const { player } = usePlayer();
  const authStatus = useAuthStore((current) => current.status);
  const principal = useRealtimePrincipal();
  const guestStatus = useEnsureGuestPrincipal(locale);
  const selfUserId = principal.userId;
  const sourceParam = searchParams.get('source');
  // 'practice_bot' = guest "Play now" from the public page: an immediate bot
  // match. A member opening that URL simply gets the normal online flow.
  const source = sourceParam === 'friend_lobby'
    ? 'friend_lobby'
    : sourceParam === 'practice_bot' && principal.kind !== 'member' ? 'practice_bot' : 'matchmaking';
  const practiceBot = source === 'practice_bot' && principal.kind === 'guest';
  // From the Rejoin card: back into a running match, never a new search (the match may have ended meanwhile).
  const rejoining = sourceParam === 'rejoin';
  const packParam = searchParams?.get('pack') ?? null;
  const theme = isGridPack(packParam) ? packParam : 'european';
  const liveState = useFootballGridStore((current) => current.state);
  const boardPreload = useFootballGridBoardPreload(liveState);
  // A game won with a line: the board stays up for a moment with the line crossed out before the result takes
  // over. Only for a game this screen saw being played; one that was already over when the page loaded goes
  // straight to its result.
  const [watchedMatchId, setWatchedMatchId] = useState<string | null>(null);
  const [lineShownMatchId, setLineShownMatchId] = useState<string | null>(null);
  const liveMatchId = liveState?.phase === 'turn' ? liveState.matchId : null;
  if (liveMatchId && liveMatchId !== watchedMatchId) setWatchedMatchId(liveMatchId);
  const winLine = useMemo(() => (
    liveState?.phase === 'terminal'
      ? gridWinLine(liveState.claims.map((claim) => ({ cellIndex: claim.cellIndex, owner: claim.claimantUserId })), liveState.winnerUserId)
      : null
  ), [liveState]);
  const finishedMatchId = liveState?.phase === 'terminal' ? liveState.matchId : null;
  const provedWin = liveState?.phase === 'terminal' && liveState.challenge?.status === 'resolved'
    && liveState.challenge.pendingWin && liveState.challenge.outcome === 'passed';
  const showingWinLine = winLine !== null && finishedMatchId !== null && finishedMatchId === watchedMatchId && finishedMatchId !== lineShownMatchId;
  useEffect(() => {
    if (!showingWinLine || !finishedMatchId) return;
    const hold = SEASON_3_ENABLED ? GRID_WALL_WIN_HOLD_MS : GRID_WIN_LINE_HOLD_MS;
    // A win that a "Prove it" quiz just upheld: the deciding answer and its result card are seen first.
    const timer = window.setTimeout(() => setLineShownMatchId(finishedMatchId), provedWin ? Math.max(hold, CHALLENGE_REVEAL_MS) : hold);
    return () => window.clearTimeout(timer);
  }, [finishedMatchId, showingWinLine, provedWin]);

  // A board of a series that goes on stays up (its line, then the answers its open squares would have taken) until
  // the next board is ready to be revealed: the gap between two boards is spent on this one, with the next board's
  // handoff and loading running under it. Only a board this screen saw being played.
  const liveCompleted = useFootballGridStore((current) => current.completed);
  const liveLastResult = useFootballGridStore((current) => current.lastGameResult);
  const [held, setHeld] = useState<FootballGridCompletedPayload | null>(null);
  const [heldOverId, setHeldOverId] = useState<string | null>(null);
  if (liveCompleted && liveCompleted.matchId === watchedMatchId && liveLastResult?.matchId === liveCompleted.matchId
    && held?.matchId !== liveCompleted.matchId) setHeld(liveCompleted);
  const heldMatchId = held?.matchId ?? null;
  useEffect(() => {
    if (!heldMatchId) return;
    const timer = window.setTimeout(() => setHeldOverId(heldMatchId), GRID_BOARD_HOLD_MAX_MS);
    return () => window.clearTimeout(timer);
  }, [heldMatchId]);

  const grid = useRealtimeFootballGrid({
    // A held board is the result on screen: its delivery is confirmed at once.
    holdCompletionAck: showingWinLine && heldMatchId !== finishedMatchId,
    enabled: principal.kind !== 'none',
    selfUserId,
    locale,
    theme,
    // A `source` query never authorizes matchmaking: guests only ever arrive from
    // a room — or, for "Play now", start a practice bot match the server gates.
    autoStart: (source === 'matchmaking' && principal.kind === 'member' && !rejoining) || practiceBot,
    // The only search a guest has, also after coming back to a running match.
    startMode: principal.kind === 'guest' ? 'practice_bot' : 'queue',
    assetsReady: boardPreload.ready,
  });
  useFootballGridAnalytics({
    selfUserId,
    theme,
    search: grid.search,
    state: grid.state,
    opponent: grid.opponent,
    series: grid.series,
    completed: grid.completed,
    lastGameResult: grid.lastGameResult,
    commandResult: grid.commandResult,
  });
  useFootballGridAudio({
    search: grid.search,
    state: grid.state,
    commandResult: grid.commandResult,
  });
  const connectionHealth = useRealtimeConnectionHealth();
  const connectionDegraded =
    connectionHealth.phase === 'reconnecting' || connectionHealth.phase === 'disconnected' || connectionHealth.phase === 'error';
  const showConnectionNotice = useLongDisconnect(!connectionDegraded, GAME_DISCONNECT_NOTICE_MS);
  const [selectedCell, setSelectedCell] = useSelectedCell(liveState);
  const [searchCount, setSearchCount] = useState(0);
  // Asked about one running board: it closes when that board ends, and never carries over to the next one of the series.
  const [quitMatchId, setQuitMatchId] = useState<string | null>(null);
  const karma = useMatchKarma('grid', liveState?.matchId ?? grid.state?.matchId, source === 'matchmaking');
  const emoteContest = grid.completed?.series?.seriesId ?? grid.series?.seriesId;
  const showQuit = quitMatchId !== null && quitMatchId === liveState?.matchId && liveState.phase !== 'terminal';
  // The match this player has already seen the showdown intro for.
  // Grid settles once per series, under its series id, even for a one-board series.
  // Asked by the board id (the server finds its series); a completion without its series still gets its result.
  const finishedSeries = grid.completed?.series;
  const gridRank = useRankResult(grid.completed && (!finishedSeries || finishedSeries.finished) ? grid.completed.matchId : null,
    SEASON_3_ENABLED && source === 'matchmaking', 'grid', finishedSeries?.seriesId ?? null);
  const [showdownMatchId, setShowdownMatchId] = useState<string | null>(null);
  const viewedRef = useRef(false);
  const engagementEndedRef = useRef(false);
  const engagementCleanupTimerRef = useRef<number | null>(null);
  const activeStartedAtRef = useRef<number | null>(null);
  const activeDurationMsRef = useRef(0);
  const startedMatchIdsRef = useRef(new Set<string>());
  const completedMatchIdsRef = useRef(new Set<string>());
  const visitStartedRef = useRef(0);
  const handledCommandIdsRef = useRef(new Set<string>());
  const handledTurnResolutionsRef = useRef(new Set<string>());
  const statsRef = useRef({ selections: 0, answers: 0, correct: 0, wrong: 0, passes: 0, timeouts: 0 });
  const latestStateRef = useRef(grid.state);
  const storedChecking = useFootballGridStore((current) => current.checking);
  const checking = liveCheckingFor(storedChecking, grid.state);
  const checkCopy = checking ? liveCheckCopy(locale, checking.actorUserId === selfUserId) : null;
  const commandBusy = Boolean(grid.pendingCommandId || checking);
  // Belongs to the square and turn the name was typed in, nowhere else.
  const typed = grid.typed?.matchId === grid.state?.matchId && grid.typed?.turnNumber === grid.state?.turnNumber ? grid.typed : null;
  const answerNotice = commandBusy ? null : undecidedAnswerNotice(typed?.error ?? null, locale);
  // With the answer box closed, the strip under the board is the only place left to say it.
  // A challenge that cannot be called has its own place to say so (the "Prove it" button goes).
  const stripError = answerNotice && selectedCell === null ? answerNotice
    : undecidedAnswerNotice(grid.error, locale) || grid.error?.meta?.gridCode === 'CHALLENGE_UNAVAILABLE' ? null : gridErrorText(grid.error, locale);
  const clock: GridClock = {
    deadlineAt: grid.state?.turnDeadlineAt ?? grid.state?.phaseDeadlineAt ?? grid.state?.reconnectDeadlineAt ?? null,
    serverTimeOffsetMs: grid.serverTimeOffsetMs,
    frozen: checking !== null,
    startedAt: checking?.startedAt,
  };
  const remaining = useRemaining(clock, grid.state?.phase === 'turn' ? lastSeconds : inSeconds);
  // While a "Prove it" challenge is being decided nobody is on the clock to answer.
  const isMyTurn = Boolean(grid.state?.phase === 'turn' && grid.state.currentPlayerUserId === selfUserId && !challengeOpen(grid.state));
  // The held board gives way when the next one is on the wall: its last 3 s of countdown (the reveal), or play itself.
  const nextBoard = held && liveState && liveState.matchId !== held.matchId ? liveState : null;
  const nextShowing = Boolean(nextBoard && nextBoard.phase !== 'handoff' && nextBoard.phase !== 'loading'
    && (nextBoard.phase !== 'countdown' || (remaining > 0 && remaining <= FOOTBALL_GRID_BOARD_REVEAL_MS)));
  if (held && held.matchId !== heldOverId && nextShowing) setHeldOverId(held.matchId);
  const holding = held !== null && held.matchId !== heldOverId && !nextShowing;
  // What the player last picked and sent, to say it back when it is refused or the clock runs out on it.
  const [lastPick, setLastPick] = useState<{ key: string; cell: number } | null>(null);
  const [sent, setSent] = useState<{ key: string; cell: number; text: string } | null>(null);
  const [closedVerdictKey, setClosedVerdictKey] = useState<string | null>(null);
  // Refused answers of the running board: each can be reported as a missing answer until the board ends.
  const [refused, setRefused] = useState<Array<{ matchId: string; attemptId: string; text: string }>>([]);
  const [seenResult, setSeenResult] = useState(grid.commandResult);
  if (grid.commandResult !== seenResult) {
    setSeenResult(grid.commandResult);
    const result = grid.commandResult;
    if (result?.attemptId && (result.outcome === 'wrong' || result.outcome === 'ambiguous') && !refused.some((entry) => entry.attemptId === result.attemptId)) {
      setRefused([...refused.filter((entry) => entry.matchId === result.matchId), { matchId: result.matchId, attemptId: result.attemptId, text: sent?.text ?? '' }]);
    }
  }
  // The wall is sending balls (3D, full motion): a refusal is then said once its ball is back out, not before.
  const [shooting, setShooting] = useState(false);
  const landMs = shooting ? KICK_LAND_MS : 0;
  // The last turn of the board in play, and the answer result that belongs to it.
  const lastTurn = grid.turnResolved && grid.state && grid.turnResolved.matchId === grid.state.matchId
    && grid.state.phase !== 'terminal' && grid.state.turnNumber === grid.turnResolved.state.turnNumber ? grid.turnResolved : null;
  const lastResult = lastTurn && grid.commandResult && grid.commandResult.matchId === lastTurn.matchId
    && grid.commandResult.stateVersion === lastTurn.state.stateVersion ? grid.commandResult : null;
  const turnBefore = lastTurn ? `${lastTurn.matchId}:${lastTurn.state.turnNumber - 1}` : null;
  const ownMiss = lastTurn && lastTurn.actorUserId === selfUserId
    && (lastTurn.outcome === 'wrong' || lastTurn.outcome === 'already_used' || lastTurn.outcome === 'timeout') ? lastTurn : null;
  const usedCell = grid.state && ownMiss?.outcome === 'already_used' ? usedCellOf(grid.state, lastResult) : null;
  const verdict: GridVerdict | null = ownMiss && grid.state ? {
    key: `${ownMiss.matchId}:${ownMiss.state.stateVersion}`,
    kind: ownMiss.outcome === 'timeout' ? 'timeout' : ownMiss.outcome === 'already_used' ? 'already_used' : lastResult?.reason ?? 'wrong',
    cell: ownMiss.outcome === 'timeout' ? (lastPick?.key === turnBefore ? lastPick.cell : null) : ownMiss.cellIndex,
    text: ownMiss.outcome !== 'timeout' && sent?.key === turnBefore ? sent.text : '',
    usedCell,
    usedName: claimedPlayerName(grid.state.claims, usedCell, locale),
    attemptId: lastResult?.outcome === 'wrong' ? lastResult.attemptId : null,
  } : null;
  // The rival's celebration over a wrong answer is for the one who missed: the refusal's sheet would cover it on a phone, so it comes after.
  const jeerMs = shooting && ownMiss?.outcome === 'wrong' ? gridMissSceneMs(grid.opponent?.items?.moments) : 0;
  const verdictOn = useShownFor(verdict?.key ?? null, verdict && verdict.kind !== 'timeout' ? landMs + jeerMs : 0, verdict?.kind === 'timeout' ? GRID_TIMEOUT_SHOWN_MS : GRID_VERDICT_SHOWN_MS);
  const shownVerdict = verdict && verdictOn && verdict.key !== closedVerdictKey ? verdict : null;
  // What the rival just did, said in a line: a skip and a turn that ran out move no ball, so nothing else shows them.
  const rivalName = grid.opponent?.username ?? copy.opponent;
  const tried = lastTurn?.outcome === 'wrong' && lastTurn.attempted ? localizedPlayerName(locale, lastTurn.attempted.name, lastTurn.attempted) : null;
  const turnEvent: GridEvent | null = !lastTurn ? null
    : lastTurn.actorUserId === selfUserId
      ? (lastTurn.outcome === 'pass' ? { key: `${lastTurn.matchId}:${lastTurn.state.stateVersion}`, text: fb.youSkipped, tone: 'info' } : null)
      : lastTurn.outcome === 'pass' ? { key: `${lastTurn.matchId}:${lastTurn.state.stateVersion}`, text: fillFeedback(fb.rivalSkipped, { name: rivalName }), tone: 'info' }
        : lastTurn.outcome === 'timeout' ? { key: `${lastTurn.matchId}:${lastTurn.state.stateVersion}`, text: fillFeedback(fb.rivalTimedOut, { name: rivalName }), tone: 'info' }
          : lastTurn.outcome === 'wrong' || lastTurn.outcome === 'already_used'
            ? { key: `${lastTurn.matchId}:${lastTurn.state.stateVersion}`, text: tried ? fillFeedback(fb.rivalTried, { name: rivalName, player: tried }) : fillFeedback(fb.rivalMissed, { name: rivalName }), tone: 'bad' }
            : null;
  const eventOn = useShownFor(turnEvent?.key ?? null, turnEvent?.tone === 'bad' ? landMs : 0, GRID_EVENT_SHOWN_MS);

  useEffect(() => {
    latestStateRef.current = grid.state;
  }, [grid.state]);

  useEffect(() => {
    if (engagementCleanupTimerRef.current !== null) {
      window.clearTimeout(engagementCleanupTimerRef.current);
      engagementCleanupTimerRef.current = null;
    }
    if (!viewedRef.current) {
      viewedRef.current = true;
      visitStartedRef.current = Date.now();
      activeStartedAtRef.current = document.visibilityState === 'visible' ? Date.now() : null;
      trackFootballGridViewed({ surface: source, gridId: 'pending', opponentType: practiceBot ? 'bot' : 'human' });
      trackFootballGridPlayStarted({ surface: source, gridId: 'pending', opponentType: practiceBot ? 'bot' : 'human' });
    }

    const accrueActiveTime = (now: number) => {
      if (activeStartedAtRef.current === null) return;
      activeDurationMsRef.current += Math.max(0, now - activeStartedAtRef.current);
      activeStartedAtRef.current = null;
    };
    const handleVisibility = () => {
      const now = Date.now();
      if (document.visibilityState === 'visible') {
        if (activeStartedAtRef.current === null) activeStartedAtRef.current = now;
      } else {
        accrueActiveTime(now);
      }
    };
    const finishEngagement = () => {
      if (engagementEndedRef.current) return;
      engagementEndedRef.current = true;
      const now = Date.now();
      accrueActiveTime(now);
      const snapshot = latestStateRef.current;
      const stats = statsRef.current;
      trackFootballGridEngagementEnded({
        surface: source,
        gridId: snapshot?.board.boardId ?? 'pending',
        opponentType: snapshot?.players.some((entry) => entry.isBot) ? 'bot' : 'human',
        elapsedSeconds: visitStartedRef.current ? (now - visitStartedRef.current) / 1_000 : 0,
        activeSeconds: activeDurationMsRef.current / 1_000,
        matchesStarted: startedMatchIdsRef.current.size,
        matchesCompleted: completedMatchIdsRef.current.size,
        cellSelections: stats.selections,
        answersSubmitted: stats.answers,
        correctAnswers: stats.correct,
        wrongAnswers: stats.wrong,
        passes: stats.passes,
        timeouts: stats.timeouts,
      });
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', finishEngagement);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', finishEngagement);
      engagementCleanupTimerRef.current = window.setTimeout(finishEngagement, 0);
    };
  }, [practiceBot, source]);

  useEffect(() => {
    if (!grid.state || grid.state.phase === 'handoff' || grid.state.phase === 'loading') return;
    startedMatchIdsRef.current.add(grid.state.matchId);
  }, [grid.state]);

  useEffect(() => {
    if (!grid.completed) return;
    completedMatchIdsRef.current.add(grid.completed.matchId);
  }, [grid.completed]);

  // A match that moved the player's Elo shows that, and not the old Tic Tac Toe points beside it.
  const rated = !!gridRank && gridRank.state !== 'unrated';
  const eloGate = SEASON_3_ENABLED && source === 'matchmaking';

  useEffect(() => {
    if (!grid.commandResult) return;
    if (handledCommandIdsRef.current.has(grid.commandResult.commandId)) return;
    handledCommandIdsRef.current.add(grid.commandResult.commandId);
    if (grid.commandResult.outcome === 'correct') statsRef.current.correct += 1;
    if (grid.commandResult.outcome === 'wrong' || grid.commandResult.outcome === 'already_used') statsRef.current.wrong += 1;
  }, [grid.commandResult]);

  useEffect(() => {
    if (!grid.turnResolved || grid.turnResolved.outcome !== 'timeout') return;
    const resolutionKey = `${grid.turnResolved.matchId}:${grid.turnResolved.state.stateVersion}`;
    if (handledTurnResolutionsRef.current.has(resolutionKey)) return;
    handledTurnResolutionsRef.current.add(resolutionKey);
    statsRef.current.timeouts += 1;
  }, [grid.turnResolved]);

  // A match of another game is running: Play shows the way back into it.
  const playingElsewhere = grid.refused && !grid.state && !grid.completed;
  useEffect(() => {
    if (playingElsewhere) router.replace('/play');
  }, [playingElsewhere, router]);

  const handleCancel = () => {
    grid.actions.cancelSearch();
    router.push('/play');
  };
  const handleSend = (text: string, suggestion?: GridTypeaheadPlayer) => {
    if (selectedCell === null || !grid.state || !grid.actions.submitAnswer(selectedCell, text, suggestion?.id)) return false;
    statsRef.current.answers += 1;
    setSent({ key: `${grid.state.matchId}:${grid.state.turnNumber}`, cell: selectedCell, text: text.trim() });
    return true;
  };
  const selectCell = (cell: number | null) => {
    setSelectedCell(cell);
    setLastPick(cell === null || !grid.state ? null : { key: `${grid.state.matchId}:${grid.state.turnNumber}`, cell });
  };
  const handlePass = () => {
    if (grid.actions.pass()) statsRef.current.passes += 1;
  };
  const handleFindNew = () => {
    selectCell(null);
    setSearchCount((count) => count + 1);
    if (principal.kind === 'guest') markPracticeSearchInUrl();
    grid.actions.startSearch();
  };

  // A guest with nothing to attach to (direct /tic-tac-toe visit, expired
  // match) has no search to run: back to the friend hub instead of an idle
  // search screen. The grace period lets a reload's grid:state snapshot land.
  const friendMatchId = source === 'friend_lobby' && grid.state && grid.state.phase !== 'terminal' ? grid.state.matchId : null;
  useEffect(() => { if (friendMatchId) noteFriendGridMatch(friendMatchId); }, [friendMatchId]);
  // Once a match (or an error) has been here, an empty screen is a new search the player asked for, with its Cancel.
  const [arrived, setArrived] = useState(false);
  if (!arrived && (grid.state || grid.completed || grid.error)) setArrived(true);
  const guestIdle = !rejoining && principal.kind === 'guest' && !practiceBot && searchCount === 0 && !grid.state && !grid.completed && grid.search.state === 'idle' && !grid.error;
  useEffect(() => {
    if (!guestIdle) return;
    const timer = window.setTimeout(() => router.replace('/play/friend'), 2_500);
    return () => window.clearTimeout(timer);
  }, [guestIdle, router]);

  // A guest arriving from a room is still resolving its principal for a moment.
  const guestResolving = authStatus === 'anonymous' && principal.kind === 'none' && guestStatus !== 'refused' && GUEST_LOBBIES_ENABLED;
  if (authStatus === 'loading' || guestResolving) {
    return <FootballGridNoticeScreen kind="loading" title={copy.loading} />;
  }

  if (!selfUserId) {
    return (
      <FootballGridNoticeScreen
        kind="auth"
        title={copy.signIn}
        body={copy.signInBody}
        actionLabel={copy.goSignIn}
        onAction={() => router.push('/play')}
      />
    );
  }

  if (playingElsewhere) return <FootballGridNoticeScreen kind="loading" title={copy.loading} />;

  if (!grid.state && !grid.completed) {
    if (grid.error && grid.search.state === 'idle') {
      // Said in the player's language, by the error's code: the server's own text is English.
      const noOpponent = grid.error.code === 'GRID_BOT_UNAVAILABLE';
      return (
        <FootballGridNoticeScreen
          kind="unavailable"
          title={noOpponent ? fb.expiredTitle : copy.unavailable}
          body={gridErrorText(grid.error, locale) ?? undefined}
          actionLabel={copy.retry}
          onAction={grid.actions.startSearch}
          secondaryLabel={copy.backToPlay}
          onSecondary={() => { grid.actions.clear(); router.push('/play'); }}
        />
      );
    }
    // Nobody was found before the search ran out: said here, with a way to search again, not a silent trip back to Play.
    if (grid.expired) {
      return (
        <FootballGridNoticeScreen
          kind="unavailable"
          title={fb.expiredTitle}
          body={fb.expiredBody}
          actionLabel={copy.retry}
          onAction={grid.actions.startSearch}
          secondaryLabel={copy.backToPlay}
          onSecondary={() => { grid.actions.clear(); router.push('/play'); }}
        />
      );
    }
    // Waiting for a running match to come back: no search to cancel (a cancel would forfeit the match once it arrives).
    if (!arrived && (rejoining || source === 'friend_lobby') && grid.search.state === 'idle') {
      return <FootballGridNoticeScreen kind="loading" title={copy.loading} actionLabel={copy.backToPlay} onAction={() => router.push('/play')} />;
    }
    return <SearchScreen playerName={player.username} avatar={player.avatar} customization={player.avatarCustomization} status={grid.search.state} queuedAt={grid.search.queuedAt} onCancel={handleCancel} copy={copy} />;
  }

  // The server countdown is 8 s: the kickoff gate holds for the first 5, then
  // the board mounts and builds in over the last 3 before the first turn.
  // A missing/zero deadline means "no countdown data": show the board rather than a frozen gate.
  const stagePlayers = source === 'friend_lobby' && grid.opponent && selfUserId ? [
    { id: selfUserId, name: player.username, look: player.avatarCustomization ?? { base: player.avatar } },
    { id: grid.opponent.id, name: grid.opponent.username, look: grid.opponent.avatarCustomization ?? { base: grid.opponent.avatarUrl ?? undefined }, items: grid.opponent.items },
  ] : [];
  const boardRevealing = grid.state?.phase === 'countdown' && (remaining <= 0 || remaining <= FOOTBALL_GRID_BOARD_REVEAL_MS);
  const gateSeconds = Math.max(1, Math.ceil((remaining - FOOTBALL_GRID_BOARD_REVEAL_MS) / 1_000));
  if (!holding && grid.state && (grid.state.phase === 'handoff' || grid.state.phase === 'loading' || (grid.state.phase === 'countdown' && !boardRevealing))) {
    const firstGame = (grid.series?.gameIndex ?? 1) === 1;
    if (firstGame && grid.opponent && showdownMatchId !== grid.state.matchId) {
      const opponent = grid.opponent;
      const matchId = grid.state.matchId;
      if (SEASON_3_ENABLED) return (
        <GridShowdown karma={karma} matchId={matchId} rated={source === 'matchmaking'} selfUserId={selfUserId} opponent={opponent}
          selfName={player.username} selfLook={player.avatarCustomization ?? { base: player.avatar }} onComplete={() => setShowdownMatchId(matchId)} />
      );
      return (
        <ShowdownScreen
          matchType={source === 'matchmaking' ? 'ranked' : 'friendly'}
          playerUsername={player.username}
          playerAvatar={player.avatar}
          opponentUsername={opponent.username}
          opponentAvatar={opponent.avatarUrl ?? ''}
          onComplete={() => setShowdownMatchId(matchId)}
          playerInfo={{
            username: player.username,
            avatar: player.avatar,
            avatarCustomization: player.avatarCustomization,
            level: player.level,
          }}
          opponentInfo={{
            username: opponent.username,
            avatar: opponent.avatarUrl ?? '',
            avatarCustomization: opponent.avatarCustomization,
            ballId: opponent.ballId,
            isAi: opponent.isAiOpponent,
            pingMs: opponent.pingMs,
          }}
        />
      );
    }
    if (grid.lastGameResult && grid.series && grid.lastGameResult.series.seriesId === grid.series.seriesId) {
      return (
        <SeriesSplash
          result={grid.lastGameResult}
          selfUserId={selfUserId}
          selfName={player.username}
          selfCustomization={player.avatarCustomization ?? { base: player.avatar }}
          opponent={grid.opponent}
          countdownSeconds={grid.state.phase === 'countdown' ? gateSeconds : null}
          copy={copy}
          nextOpenerUserId={grid.state.matchId !== grid.lastGameResult.matchId ? grid.state.openerUserId : null}
        />
      );
    }
    return (
      <FriendlyStage players={stagePlayers}>
        {/* The pre-board screens froze silently when the transport dropped
            (observed: countdown stuck at 1) — surface the drop here too. */}
        {showConnectionNotice && (
          <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center">
            <div role="status" aria-live="polite" className="flex items-center gap-2 rounded-full bg-black/70 px-4 py-1.5 shadow-lg backdrop-blur-sm">
              <LoaderCircle className="size-3.5 animate-spin text-brand-yellow" aria-hidden="true" />
              <span className="font-poppins text-[11px] font-black uppercase tracking-wide text-white">{copy.reconnectingStrip}</span>
            </div>
          </div>
        )}
        {/* Ranked's kickoff gate: tier-framed avatars with ready ticks, 5 s puck. Season 3 rates each game by Elo
            (shown on the versus screen), so the Season 2 points stay off this gate. */}
        <HideRankScope on={eloGate}>
        <KickoffCountdownOverlay
          countdownDisplay={grid.state.phase === 'countdown' ? gateSeconds : 5}
          phase="kickoff"
          waiting={grid.state.phase !== 'countdown'}
          waitingLabel={copy.ready}
          durationMs={5_000}
          runKey={`${grid.state.matchId}:${grid.state.phase}`}
          playerName={player.username}
          opponentName={grid.opponent?.username ?? copy.opponent}
          playerAvatarBase={player.avatar}
          opponentAvatarBase={grid.opponent?.avatarUrl ?? undefined}
          playerAvatarCustomization={player.avatarCustomization}
          opponentAvatarCustomization={grid.opponent?.avatarCustomization ?? null}
          playerRankPoints={eloGate ? null : player.rankPoints ?? null}
          opponentRankPoints={eloGate ? null : grid.opponent?.rp ?? null}
          playerReady={grid.state.phase === 'countdown' || Boolean(grid.state.players.find((p) => p.userId === selfUserId)?.ready)}
          opponentReady={grid.state.phase === 'countdown' || Boolean(grid.state.players.find((p) => p.userId !== selfUserId)?.ready)}
          className={cn(
            "w-full bg-surface-page-alt bg-[url('/assets/bg-pattern.webp')] bg-cover bg-center bg-no-repeat",
            SEASON_3_ENABLED && stagePlayers.length === 2 ? "h-full min-h-0" : "h-dvh min-h-dvh",
          )}
        />
        </HideRankScope>
      </FriendlyStage>
    );
  }

  if (!holding && !showingWinLine && grid.completed && grid.state?.phase === 'terminal' && grid.lastGameResult && grid.lastGameResult.matchId === grid.completed.matchId) {
    return (
      <SeriesSplash
        result={grid.lastGameResult}
        selfUserId={selfUserId}
        selfName={player.username}
        selfCustomization={player.avatarCustomization ?? { base: player.avatar }}
        opponent={grid.opponent}
        countdownSeconds={null}
        copy={copy}
      />
    );
  }

  if (!holding && !showingWinLine && grid.completed && grid.state?.phase === 'terminal') {
    const won = grid.state.winnerUserId === selfUserId;
    const draw = !grid.state.winnerUserId;
    const seriesDone = grid.completed.series?.finished && grid.completed.series.format !== 'single' ? grid.completed.series : null;
    const myClaims = seriesDone
      ? (selfUserId ? seriesDone.wins[selfUserId] ?? 0 : 0)
      : grid.state.claims.filter((claim) => claim.claimantUserId === selfUserId).length;
    const theirClaims = seriesDone
      ? rivalWins(seriesDone, selfUserId)
      : grid.state.claims.length - myClaims;
    const rematchPending = grid.rematch?.status === 'pending';
    const accepted = Boolean(grid.rematch?.acceptedUserIds.includes(selfUserId));
    const ended = grid.state;
    // Undefined until the server has said so.
    const counts = source !== 'matchmaking' || finishedSeries?.finished === false || gridRank?.state === 'unrated' ? false : gridRank ? true : undefined;
    return (
      <main className="min-h-dvh overflow-y-auto bg-surface-page-alt bg-cover bg-center bg-no-repeat px-5 py-10 text-white" style={GRID_BACKGROUND_STYLE}>
        <div className="mx-auto max-w-3xl text-center font-poppins">
          <div className="mx-auto max-w-xl">
          <SeatEmotes source="grid" matchId={grid.completed.matchId} contest={emoteContest} place={(seriesDone ? seriesDone.winnerUserId === selfUserId : won) ? 'won' : 'lost'} selfUserId={selfUserId} enabled={source === 'matchmaking'}>{(emotes) => (
          <GridResultHero
            emotes={source === 'matchmaking' ? emotes : undefined}
            copy={copy}
            title={completionTitle(ended.completionReason, won, draw, copy, finishedSeries, selfUserId)}
            tone={seriesDone
              ? (!seriesDone.winnerUserId ? 'draw' : seriesDone.winnerUserId === selfUserId ? 'win' : 'loss')
              : won ? 'win' : draw ? 'draw' : 'loss'}
            note={resultNote(ended, won, draw, copy, locale, Boolean(seriesDone))}
            // Drawn boards move neither number: the label says how many there were.
            scoreLabel={seriesDone ? [GRID_REVIEW_COPY[locale].boardsWon, ...(seriesDone.draws > 0 ? [fillFeedback(fb.draws, { n: seriesDone.draws })] : [])].join(' · ') : null}
            selfName={player.username}
            selfCustomization={player.avatarCustomization ?? { base: player.avatar }}
            opponentName={grid.opponent?.username ?? copy.opponent}
            opponentCustomization={grid.opponent?.avatarCustomization ?? { base: grid.opponent?.avatarUrl ?? undefined }}
            friendTargetId={gridFriendTarget(ended, grid.opponent, selfUserId,
              principal.kind === 'member' && !practiceBot && grid.capabilities?.canAddFriend === true
                && ((source === 'matchmaking' && !rejoining) || grid.capabilities.guestsChecked === true))}
            myScore={myClaims}
            theirScore={theirClaims}
          >
            {/* First thing under the score: the offer runs out while the players read what the match paid and the boards. */}
            {rematchPending && (
              <GridRematchOffer
                accepted={accepted}
                clock={{ deadlineAt: grid.rematch?.expiresAt ?? null, serverTimeOffsetMs: grid.serverTimeOffsetMs }}
                copy={copy}
                locale={locale}
                onAccept={grid.actions.acceptRematch}
                onDecline={grid.actions.declineRematch}
              />
            )}
            <SaveForShirt ranked={counts} paying={!gridRank || gridRank.state === 'pending'} className="mt-3" />
          </GridResultHero>
          )}</SeatEmotes>
          {gridRank && <RankResultPanel className="mx-auto my-4 max-w-md" result={gridRank} locale={locale} returnTo="/tic-tac-toe" />}
          {grid.completed.rewards && (
            <GridRewards
              rewards={grid.completed.rewards}
              locale={locale}
              // A match that moved the rating shows that above, and its coins with it.
              showTp={!rated}
              showCoins={!(gridRank?.state === 'settled' && gridRank.coins)}
            />
          )}
          <WithoutShirt ranked={counts}><ResultOffer className="mt-4" /></WithoutShirt>
          </div>

          <GridSeriesReview
            last={grid.state}
            boards={grid.review?.matchId === grid.completed.matchId ? grid.review.boards : null}
            answers={grid.answers}
            selfUserId={selfUserId}
            onRequestReview={grid.actions.requestReview}
            onRequestAnswers={grid.actions.requestAnswers}
          />

          <div className="mx-auto mt-7 max-w-xl space-y-3">
            {/* Hide "find new" while a rematch window is live or the series
                has already started its next match, so a public search cannot
                race the pending rematch handoff. */}
            {(source === 'matchmaking' || practiceBot) && (!grid.rematch || grid.rematch.status === 'declined' || grid.rematch.status === 'expired') && (
              <button type="button" onClick={handleFindNew} className="w-full rounded-2xl bg-brand-green px-6 py-4 font-black uppercase text-white transition-colors hover:bg-brand-green-deep">{copy.newOpponent}</button>
            )}
            {source === 'friend_lobby' && !rematchPending && (
              <button type="button" onClick={() => { grid.actions.clear(); router.push('/play/friend'); }} className="w-full rounded-2xl bg-brand-blue px-6 py-4 font-bold text-white">{t('friendHub.title')}</button>
            )}
            <GuestResultsCta />
            <button type="button" onClick={() => { grid.actions.clear(); router.push('/play'); }} className="w-full rounded-2xl border border-white/15 px-6 py-4 font-bold text-white/70">{copy.backToPlay}</button>
          </div>
        </div>
      </main>
    );
  }

  // A held board is drawn exactly as it ended; otherwise the board in play.
  const state = holding ? held.state : grid.state;
  if (!state) return null;
  // The next board can arrive while the last answer's result is still held.
  const commandResult = grid.commandResult?.matchId === state.matchId ? grid.commandResult : null;
  const feedback = commandResult?.outcome;
  const selectedCellIsClaimed = selectedCell !== null && state.claims.some((claim) => claim.cellIndex === selectedCell);
  const boardSeries = holding ? held.series ?? grid.series : grid.series;
  const iStart = state.openerUserId === selfUserId;
  const starts = { text: iStart ? fb.youStart : fillFeedback(fb.rivalStarts, { name: rivalName }), mine: iStart };
  // Whose move it is only means something in a live turn: every other state says what it is.
  const waiting = state.phase === 'countdown' ? starts
    : state.phase === 'paused' || state.phase === 'service_interruption' ? { text: copy.paused }
      : challengeOpen(state) ? { text: fb.challengeRunning } : null;
  const me = state.players.find((entry) => entry.userId === selfUserId);
  const idleWarning = state.phase !== 'terminal' && (me?.noActionTimeouts ?? 0) >= GRID_IDLE_FORFEIT_TURNS - 1
    ? (grid.series && grid.series.format !== 'single' ? fb.idleWarning : fb.idleWarningSingle) : null;
  // "Prove it" asks for a footballer's country, position and decade of birth: the suggestions must not hand them over.
  const proveItOn = state.players.some((entry) => entry.challengeAvailable !== undefined);
  const settled = grid.commandResult && grid.typed?.commandId === grid.commandResult.commandId
    && (grid.commandResult.outcome === 'correct' || grid.commandResult.outcome === 'wrong' || grid.commandResult.outcome === 'already_used')
    ? { key: grid.commandResult.commandId, cell: grid.typed.cellIndex } : null;
  const boardRefused = refused.filter((entry) => entry.matchId === state.matchId && entry.attemptId !== shownVerdict?.attemptId);
  // How the held board ended, and what comes next, where the turn and the clock were.
  const heldWon = holding && state.winnerUserId === selfUserId;
  const heldDrawn = holding && !state.winnerUserId;
  const nextCountdown = holding && nextBoard?.phase === 'countdown' && remaining > FOOTBALL_GRID_BOARD_REVEAL_MS ? gateSeconds : null;
  const heldResult = holding && boardSeries ? {
    title: fill(heldDrawn ? copy.gameDrawn : heldWon ? copy.gameWon : copy.gameLost, { n: boardSeries.gameIndex }),
    note: completionNote(state.completionReason, heldWon, heldDrawn, copy),
    next: nextBoard
      ? [nextBoard.openerUserId === selfUserId ? fb.youStart : fillFeedback(fb.rivalStarts, { name: rivalName }), ...(nextCountdown !== null ? [fillFeedback(fb.nextBoardIn, { n: nextCountdown })] : [])].join(' · ')
      : copy.nextGameSoon,
    tone: heldDrawn ? 'draw' as const : heldWon ? 'win' as const : 'loss' as const,
  } : null;
  // The answers its open squares would have taken come once the last ball has landed (and a quiz's result was seen).
  const heldLine = holding && gridWinLine(state.claims.map((claim) => ({ cellIndex: claim.cellIndex, owner: claim.claimantUserId })), state.winnerUserId) !== null;
  const heldProved = holding && state.challenge?.status === 'resolved' && state.challenge.pendingWin && state.challenge.outcome === 'passed';
  const openAnswers = holding
    ? { byCell: gridOpenAnswers(state, held.samples), delayMs: heldProved ? CHALLENGE_REVEAL_MS : heldLine ? landMs + 150 : 400 }
    : null;
  const hud = (
        <Ticking clock={clock}>{(left) => <GridHud
          selfRankPoints={player.rankPoints ?? null}
          opponentRankPoints={grid.opponent?.rp ?? null}
          state={state}
          series={boardSeries}
          selfUserId={selfUserId}
          selfName={player.username}
          selfCustomization={player.avatarCustomization ?? { base: player.avatar }}
          opponent={grid.opponent}
          remaining={left}
          isMyTurn={isMyTurn && !holding}
          copy={copy}
          pendingCommand={commandBusy}
          myOfferPending={state.drawOffer?.byUserId === selfUserId}
          onSkip={handlePass}
          onOfferDraw={() => { grid.actions.offerDraw(); }}
          skipConfirmKey={grid.series?.seriesId ?? state.matchId}
          result={heldResult}
        />}</Ticking>
  );
  const drawOffer = (
        <AnimatePresence>
          {state.drawOffer && state.drawOffer.byUserId !== selfUserId && state.phase === 'turn' && (
            <DrawOfferPrompt key="draw-offer" copy={copy} pending={commandBusy} onRespond={(accept) => { grid.actions.respondToDraw(accept); }} />
          )}
        </AnimatePresence>
  );
  const boardFor = (shown: FootballGridState) => (
    <MatchBoard state={shown} selfUserId={selfUserId} locale={locale} selectedCell={holding ? null : selectedCell} openAnswers={openAnswers}
      onSelect={(cell) => { statsRef.current.selections += 1; selectCell(cell); grid.actions.clearCommandFeedback(); }} />
  );
  const panels = (
    <>
          {state.phase !== 'terminal' && <LiveAnswerPanel
            matchId={state.matchId}
            settled={settled}
            state={state}
            locale={locale}
            isMyTurn={isMyTurn}
            checkMessage={checkCopy ? [checkCopy.sending, checkCopy.clockPaused].join(' ') : undefined}
            sheetNotice={typed?.cellIndex === selectedCell ? answerNotice : null}
            selectedCell={selectedCellIsClaimed ? null : selectedCell}
            onSend={handleSend}
            onCancel={() => selectCell(null)}
            pending={commandBusy}
            feedback={feedback === 'wrong' || feedback === 'already_used' ? undefined : feedback}
            suggestionFacts={!proveItOn}
            verdict={shownVerdict}
            onVerdictClose={() => setClosedVerdictKey(shownVerdict?.key ?? null)}
            reportedAttemptIds={grid.reportedAttemptIds}
            onReport={grid.actions.reportMissingAnswer}
            waiting={waiting}
            event={turnEvent && eventOn ? turnEvent : null}
            warning={idleWarning}
          />}
          {holding && openAnswers && openAnswers.byCell.size > 0 && (
            <p data-grid-anchor="recap-caption" className="mt-3 text-center font-poppins text-[11px] font-bold uppercase tracking-wide text-white/60">{fb.wouldHaveCounted}</p>
          )}
          {state.phase !== 'terminal' && <GridRefusedAnswers refused={boardRefused} reportedAttemptIds={grid.reportedAttemptIds} locale={locale} onReport={(attemptId) => { grid.actions.reportMissingAnswer(attemptId); }} />}
          <ProveItButton state={state} selfUserId={selfUserId} locale={locale} pending={commandBusy} onCall={() => { grid.actions.callChallenge(); }} />
          {state.phase !== 'terminal' && <GridRulesPanel board={state.board} locale={locale} />}
        {stripError && !holding && <div className="mt-3 rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-center text-xs font-bold text-red-200">{stripError}</div>}
    </>
  );
  const strips = (
    <>
          {/* Non-blocking transport warning during live play (auction parity):
              the paused overlay only appears once the SERVER pauses the match,
              which lags the local drop — this strip covers that gap. */}
          {showConnectionNotice && state.phase !== 'paused' && (
            <div className="pointer-events-none absolute inset-x-0 top-2 z-40 flex justify-center">
              <div role="status" aria-live="polite" className="flex items-center gap-2 rounded-full bg-black/70 px-4 py-1.5 shadow-lg backdrop-blur-sm">
                <LoaderCircle className="size-3.5 animate-spin text-brand-yellow" aria-hidden="true" />
                <span className="font-poppins text-[11px] font-black uppercase tracking-wide text-white">{copy.reconnectingStrip}</span>
              </div>
            </div>
          )}
          <Ticking clock={clock}>{(left) => <PhaseOverlay state={state} remaining={left} copy={copy} selfDisconnected={connectionDegraded} starts={starts} />}</Ticking>
          {/* A typed answer the list did not know is being checked: both players see it, both clocks wait. */}
          <AnimatePresence>
            {checking && checkCopy && !holding && (
              // Above the answer sheet (z-[100]): the mover's sheet stays open while the answer is checked.
              <div key="live-check" className="pointer-events-none fixed inset-0 z-[110] grid place-items-center px-4">
                <AnswerCheck text={checking.typed ?? ''} copy={checkCopy} />
              </div>
            )}
          </AnimatePresence>
          <Ticking clock={clock}>{(left) => <GridChallengeOverlay
            state={state}
            selfUserId={selfUserId}
            rivalName={grid.opponent?.username ?? copy.opponent}
            remaining={left}
            locale={locale}
            pending={commandBusy}
            onCall={() => { grid.actions.callChallenge(); }}
            onWaive={() => { grid.actions.waiveChallenge(); }}
            onPick={(question, pick) => grid.actions.pickChallenge(question, pick)}
          />}</Ticking>
          <GridChallengeResult state={state} locale={locale} serverTimeOffsetMs={grid.serverTimeOffsetMs} />
    </>
  );
  const chrome = (
    <>
      <MatchEmotes source="grid" matchId={state.matchId} contest={emoteContest} place={state.phase === 'turn' && state.currentPlayerUserId !== selfUserId ? 'gridTheirTurn' : 'gridMyTurn'} selfUserId={selfUserId} enabled={source === 'matchmaking'} covered={selectedCell !== null || (!!liveState?.challenge && liveState.challenge.status !== 'resolved')} />
      <AuctionLeaveControl ariaLabel={copy.quit} onClick={() => setQuitMatchId(liveState?.matchId ?? null)} />
      <AuctionAudioControl />
      <LeaveMatchModal open={showQuit} onStay={() => setQuitMatchId(null)} onForfeit={() => grid.actions.forfeit()} karma={karma} />
      <KarmaVoteNotice karma={karma} />
    </>
  );
  if (SEASON_3_ENABLED) {
    const resolved = holding ? null : grid.turnResolved;
    const wall: GridMiss | null = resolved && resolved.matchId === state.matchId && (resolved.outcome === 'wrong' || resolved.outcome === 'already_used' || resolved.outcome === 'timeout')
      ? {
        key: `${resolved.matchId}:${resolved.state.stateVersion}`, userId: resolved.actorUserId, cell: resolved.outcome === 'timeout' ? null : resolved.cellIndex,
        ...(resolved.outcome === 'already_used' ? { used: { cell: usedCellOf(state, resolved.actorUserId === selfUserId ? grid.commandResult : null) } } : {}),
        // Who was tried, struck through on the square: the rival's as the game knows him, the player's own as typed.
        ...(resolved.outcome === 'wrong' ? { name: resolved.actorUserId === selfUserId ? (sent?.key === `${resolved.matchId}:${resolved.state.turnNumber - 1}` ? sent.text : null) : tried } : {}),
      }
      : null;
    return (
      <LiveGridStage
        me={{ name: player.username, look: player.avatarCustomization ?? { base: player.avatar }, moments: grid.myMoments }}
        rival={{ name: grid.opponent?.username ?? copy.opponent, look: grid.opponent?.avatarCustomization ?? { base: grid.opponent?.avatarUrl ?? undefined }, items: grid.opponent?.items }}
        state={state}
        selfUserId={selfUserId}
        locale={locale}
        selectedCell={selectedCellIsClaimed || holding ? null : selectedCell}
        miss={wall}
        tense={state.phase === 'turn' && remaining > 0 && remaining <= 5_000}
        onShooting={setShooting}
        header={<div className="mx-auto w-full max-w-[28rem] px-2 pt-1">{hud}{drawOffer}</div>}
        board={boardFor}
        foot={panels}
        overlay={<>{strips}{chrome}</>}
      />
    );
  }
  const flatLine = holding ? gridWinLine(state.claims.map((claim) => ({ cellIndex: claim.cellIndex, owner: claim.claimantUserId })), state.winnerUserId) : showingWinLine ? winLine : null;
  return (
    <>
      <MiniGameShell
        title={copy.title}
        accent="#1CB0F6"
        hideHeader
        disclaimer={false}
        backgroundImageUrl={GRID_BACKGROUND}
        wide
        scrollable
      >
        <div className="mx-auto mt-14 flex w-full max-w-[26rem] flex-1 flex-col sm:mt-16 sm:max-w-[28rem]">
        {hud}
        {drawOffer}
        <div className="mt-3" />
        <div className="relative">
          {boardFor(state)}
          {flatLine && <GridWinLine cells={flatLine} tone={state.winnerUserId === selfUserId ? 'self' : 'rival'} />}
        </div>
        {panels}
        {strips}
        </div>
      </MiniGameShell>
      {chrome}
    </>
  );
}

/** Turns in a row that run out with nothing done before the series is forfeited (the server's FOOTBALL_GRID_MAX_NO_ACTION_TIMEOUTS). */
const GRID_IDLE_FORFEIT_TURNS = 3;

function HideRankScope({ on, children }: { on: boolean; children: ReactNode }) {
  return on ? <HideRankProvider>{children}</HideRankProvider> : <>{children}</>;
}
