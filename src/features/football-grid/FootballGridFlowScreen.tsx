'use client';

import { fitTitle } from '@/lib/fitTitle';
import { FriendlyStage } from '@/features/stage/FriendlyStage';
import { answerInputProps, composingAnswer, isAndroidSend } from '@/lib/answerKeyboard';

import { StageLabel } from '@/features/stage/StageLabel';
import { GuestResultsCta } from '@/features/friend/components/GuestResultsCta';
import { GUEST_LOBBIES_ENABLED, SEASON_3_ENABLED } from '@/lib/config';
import { useEnsureGuestPrincipal, useRealtimePrincipal } from '@/lib/realtime/realtime-principal';
import { FormEvent, Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Check, LoaderCircle, UserRoundSearch } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AvatarDisplay } from '@/components/AvatarDisplay';
import { QuitMatchModal } from '@/components/match/QuitMatchModal';
import { useLocale } from '@/contexts/LocaleContext';
import { footballGridAssetUrl } from '@/lib/football-grid/assets';
import { FootballGridPortrait } from './components/FootballGridPortrait';
import { GridSeriesReview } from './GridSeriesReview';
import { GRID_REVIEW_COPY } from './gridReview.copy';
import { GridWinLine } from './components/GridWinLine';
import { CHALLENGE_REVEAL_MS, GridChallengeOverlay, GridChallengeResult, ProveItButton } from './components/GridChallenge';
import { SearchStage } from '@/features/search-stage/SearchStage';
import { tttScene } from '@/features/search-stage/scenes/ttt';
import { GRID_WIN_LINE_HOLD_MS, gridWinLine } from './winLine';
import { GRID_WALL_WIN_HOLD_MS } from './stage/gridWall';
import { LiveGridStage } from './stage/LiveGridStage';
import type { GridMiss } from './stage/GridWallStage';
import {
  loadGridTypeaheadRoster,
  searchGridPlayers,
  type GridTypeaheadPreparedPlayer,
} from '@/lib/football-grid/typeahead';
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
  FootballGridOption,
  FootballGridSeriesInfo,
} from '@/lib/realtime/socket.types';
import type { FootballGridLastGameResult } from '@/stores/footballGrid.store';
import { liveCheckingFor, useFootballGridStore } from '@/stores/footballGrid.store';
import { CheckStatus } from './CheckStatus';
import { AnswerCheck } from '@/features/sky-shot/AnswerCheck';
import { liveCheckCopy } from './liveCheck.copy';
import { useFootballGridAnalytics } from './hooks/useFootballGridAnalytics';
import { useFootballGridAudio } from './hooks/useFootballGridAudio';
import { useFootballGridBoardPreload } from './hooks/useFootballGridBoardPreload';
import { AuctionAudioControl } from '@/features/auction/components/shared/AuctionAudioControl';
import { AuctionLeaveControl } from '@/features/auction/components/shared/AuctionLeaveControl';
import { KickoffCountdownOverlay } from '@/features/possession/components/KickoffCountdownOverlay';
import { MatchHudAvatar } from '@/features/possession/components/MatchHudPrimitives';
import { RankResultPanel } from '@/features/online-kit/RankResultPanel';
import { useRankResult } from '@/features/online-kit/useRankResult';
import { GridShowdown } from './GridShowdown';
import { ShowdownScreen } from '@/components/ShowdownScreen';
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
import { BOTH_CLUES_EXPLANATION, criterionExplanation } from './criterionExplanation';
import { challengeOpen, useRealtimeFootballGrid } from './realtime/useRealtimeFootballGrid';
import type { Locale } from '@/lib/i18n/messages';
import { criterionLabel as localizedCriterionLabel } from './criterionLabel';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { localizedPlayerName } from '@/lib/football-grid/playerName';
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
    pickOne: 'Pick the footballer who fits both',
    typeInstead: 'I know one — type it instead',
    showOptions: 'Show four options',
    loadingOptions: 'Finding four footballers…',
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
    gameWon: 'შენ მოიგე {n}-ე თამაში',
    gameLost: 'მეტოქემ მოიგო {n}-ე თამაში',
    gameDrawn: '{n}-ე თამაში ფრედ დასრულდა',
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
    pickOne: 'აირჩიე ფეხბურთელი, რომელიც ორივე პირობას აკმაყოფილებს',
    typeInstead: 'ერთი ვიცი — თავად დავწერ',
    showOptions: 'ოთხი ვარიანტის ჩვენება',
    loadingOptions: 'ოთხ ფეხბურთელს ვარჩევთ…',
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
    pickOne: 'Elige al futbolista que cumple las dos pistas',
    typeInstead: 'Me sé uno: prefiero escribirlo',
    showOptions: 'Ver cuatro opciones',
    loadingOptions: 'Buscando cuatro futbolistas…',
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
    pickOne: 'İki ipucuna da uyan futbolcuyu seç',
    typeInstead: 'Birini biliyorum, kendim yazacağım',
    showOptions: 'Dört seçeneği göster',
    loadingOptions: 'Dört futbolcu bulunuyor…',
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
    pickOne: 'Выбери футболиста, который подходит под обе подсказки',
    typeInstead: 'Я знаю ответ — введу его сам',
    showOptions: 'Показать четыре варианта',
    loadingOptions: 'Ищем четырёх футболистов…',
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
    pickOne: 'Escolha o jogador que se encaixa nas duas dicas',
    typeInstead: 'Já sei um — prefiro digitar',
    showOptions: 'Ver quatro opções',
    loadingOptions: 'Procurando quatro jogadores…',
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
    pickOne: 'Wähle den Fußballer, der zu beiden Hinweisen passt',
    typeInstead: 'Ich kenne einen — lieber selbst eingeben',
    showOptions: 'Vier Optionen anzeigen',
    loadingOptions: 'Suche vier Fußballer…',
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
    pickOne: "Pilih pemain yang memenuhi kedua kriteria",
    typeInstead: "Aku tahu jawabannya — ketik saja",
    showOptions: "Tampilkan empat pilihan",
    loadingOptions: "Mencari empat pemain…",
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
    pickOne: "اختر لاعب كرة القدم الذي تنطبق عليه الصفتان",
    typeInstead: "أعرف لاعبًا — اكتب اسمه بدلًا من ذلك",
    showOptions: "عرض أربعة خيارات",
    loadingOptions: "جارٍ البحث عن أربعة لاعبين…",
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
    pickOne: "Scegli il calciatore che corrisponde a entrambi gli indizi",
    typeInstead: "Ne conosco uno — scrivilo invece",
    showOptions: "Mostra quattro opzioni",
    loadingOptions: "Ricerca di quattro calciatori…",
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
    pickOne: 'Choisis le joueur qui correspond aux deux indices',
    typeInstead: 'J’en connais un — saisis-le directement',
    showOptions: 'Afficher quatre choix',
    loadingOptions: 'Recherche de quatre joueurs…',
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
    pickOne: 'Διάλεξε τον ποδοσφαιριστή που ταιριάζει και στα δύο στοιχεία',
    typeInstead: 'Ξέρω έναν — προτιμώ να τον γράψω',
    showOptions: 'Δες τέσσερις επιλογές',
    loadingOptions: 'Αναζήτηση τεσσάρων ποδοσφαιριστών…',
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
}) {
  const seconds = Math.max(0, Math.ceil(remaining / 1_000));
  const fullTurnMs = state.settings?.turnMs ?? Math.max(FOOTBALL_GRID_DEFAULT_TURN_MS, state.turnRemainingMs ?? 0);
  const ratio = state.phase === 'turn' ? Math.min(1, Math.max(0, remaining / fullTurnMs)) : 0;
  const myWins = selfUserId ? series?.wins[selfUserId] ?? 0 : 0;
  const theirWins = opponent ? series?.wins[opponent.id] ?? 0 : 0;
  const me = state.players.find((player) => player.userId === selfUserId);
  const offerLocked = Boolean(me && (me.drawOfferLockedUntilTurn ?? 0) > state.turnNumber);
  const offerByOpponent = Boolean(state.drawOffer && state.drawOffer.byUserId !== selfUserId);
  const canOffer = state.phase === 'turn' && !state.drawOffer && !offerLocked && !pendingCommand;
  const live = state.phase === 'turn';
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
            <span className="mt-0.5 font-poppins text-[10px] font-bold uppercase tracking-wide text-white/50">
              {fill(copy.gameOf, { n: series.gameIndex, m: footballGridSeriesGames(series.format) })}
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
      <div className="mt-2 flex items-center gap-3">
        <span
          className={cn(
            'shrink-0 rounded-full px-3 py-1 font-poppins text-[11px] font-black uppercase tracking-wide',
            isMyTurn ? 'bg-brand-yellow text-black' : 'bg-white/10 text-white/70',
          )}
          aria-live="polite"
          data-grid-anchor="turn-pill"
        >
          {isMyTurn ? copy.turnPillYou : copy.turnPillOpponent}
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
      <div className="mt-2.5 flex gap-2" data-grid-anchor="hud-actions">
        <button
          type="button"
          onClick={onSkip}
          disabled={!isMyTurn || pendingCommand}
          className="h-10 flex-1 rounded-xl border-2 border-brand-red-soft/60 font-poppins text-xs font-black uppercase tracking-wide text-brand-red-soft transition-colors hover:bg-brand-red-soft/10 disabled:opacity-35"
        >
          {copy.skip}
        </button>
        <button
          type="button"
          onClick={onOfferDraw}
          disabled={!canOffer || offerByOpponent}
          title={offerLocked ? copy.drawLocked : undefined}
          className="h-10 flex-1 rounded-xl border-2 border-brand-orange/70 font-poppins text-xs font-black uppercase tracking-wide text-brand-orange transition-colors hover:bg-brand-orange/10 disabled:opacity-35"
        >
          {myOfferPending ? copy.drawRequested : copy.requestDraw}
        </button>
      </div>
      {offerLocked && !state.drawOffer && (
        <p className="mt-1.5 text-center font-poppins text-[10px] font-bold text-white/45">{copy.drawLocked}</p>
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
}: {
  result: FootballGridLastGameResult;
  selfUserId: string | null;
  selfName: string;
  selfCustomization: Parameters<typeof AvatarDisplay>[0]['customization'];
  opponent: OpponentInfo | null;
  countdownSeconds: number | null;
  copy: FootballGridCopy;
}) {
  const series = result.series;
  const myWins = selfUserId ? series.wins[selfUserId] ?? 0 : 0;
  const theirWins = opponent ? series.wins[opponent.id] ?? 0 : 0;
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
      <p className="mt-4 text-xs font-black uppercase tracking-wide text-brand-yellow">{lead}</p>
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

function useRemaining(deadlineAt: string | null, serverTimeOffsetMs: number, frozen = false, startedAt?: string): number {
  const [remaining, setRemaining] = useState(() => {
    const deadline = deadlineAt ? Date.parse(deadlineAt) : NaN;
    return Number.isFinite(deadline) ? Math.max(0, deadline - (Date.now() + serverTimeOffsetMs)) : 0;
  });
  useEffect(() => {
    // A live answer check stops both clocks: the shown time stays where it was until the next state.
    if (frozen) return;
    const update = () => {
      const deadline = deadlineAt ? Date.parse(deadlineAt) : Number.NaN;
      setRemaining(Number.isFinite(deadline) ? Math.max(0, deadline - (Date.now() + serverTimeOffsetMs)) : 0);
    };
    update();
    const interval = window.setInterval(update, 100);
    return () => window.clearInterval(interval);
  }, [deadlineAt, serverTimeOffsetMs, frozen]);
  // Both players, including a rejoining tab, freeze at the server's original check time.
  if (frozen && startedAt && deadlineAt) {
    const left = Date.parse(deadlineAt) - Date.parse(startedAt);
    if (Number.isFinite(left)) return Math.max(0, left);
  }
  return remaining;
}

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
}) {
  const claims = useMemo(() => new Map(state.claims.map((claim) => [claim.cellIndex, claim])), [state.claims]);
  // Claims carry the canonical English name; Georgian, Russian and Greek players see the roster's name in their alphabet.
  const localizedNames = LOCALIZED_NAME_LOCALES.has(locale);
  const roster = useGridTypeaheadRoster(localizedNames);
  const rosterById = useMemo(() => new Map(roster.map((player) => [player.id, player])), [roster]);
  const claimName = (claim: FootballGridClaimState) => {
    const player = localizedNames ? rosterById.get(claim.footballPlayerId) : undefined;
    return player ? localizedPlayerName(locale, claim.displayName ?? player.nameEn, player) : null;
  };
  const isMyTurn = state.phase === 'turn' && state.currentPlayerUserId === (activeUserId ?? selfUserId) && !challengeOpen(state);
  return (
    <motion.div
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
          const name = claim && (claimName(claim) ?? claim.displayName ?? FOOTBALL_GRID_COPY[locale].claimed);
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
              {claim ? <ClaimedCell claim={claim} isMine={claim.claimantUserId === selfUserId} claimedLabel={FOOTBALL_GRID_COPY[locale].claimed} displayName={name} portrait={renderPortrait?.(claim)} /> : (
                <span className="absolute inset-0 grid place-items-center font-poppins text-lg font-black text-white/15">·</span>
              )}
            </motion.button>
          );
        }),
      ])}
    </motion.div>
  );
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
  return state.players.find((player) => player.userId === opponent.id && !player.isBot)?.userId;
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

      {/* Player · score · opponent — mirrors the ranked results hero. */}
      <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-5">
        <div className="flex min-w-0 flex-col items-center gap-2">
          <AvatarDisplay
            customization={selfCustomization}
            size="lg"
            shape="square"
            assetResolver={resolveGridAvatarAsset}
          />
          <span dir="auto" className="w-full truncate text-center text-sm font-semibold uppercase text-white">{selfName}</span>
        </div>

        <div className="flex flex-col items-center">
          <div className="scoreline flex h-[44px] min-w-[110px] items-center justify-center rounded-[20px] bg-brand-blue px-5 text-2xl font-semibold tabular-nums text-white sm:h-[51px] sm:min-w-[133px] sm:px-6 sm:text-[36px]">
            <AnimatedCounter from={0} to={myScore} delay={0.25} />
            <span className="mx-1 sm:mx-1.5">:</span>
            <AnimatedCounter from={0} to={theirScore} delay={0.25} />
          </div>
          {scoreLabel && <span className="mt-1.5 text-center text-xs font-bold text-white/70">{scoreLabel}</span>}
        </div>

        <div className="flex min-w-0 flex-col items-center gap-2">
          <AvatarDisplay
            customization={opponentCustomization}
            size="lg"
            shape="square"
            className="-scale-x-100"
            assetResolver={resolveGridAvatarAsset}
          />
          <span dir="auto" className="w-full truncate text-center text-sm font-semibold uppercase text-white">{opponentName}</span>
        </div>
      </div>
      {friendTargetId && (
        <div className="mt-2 flex justify-end">
          <AddOpponentFriendButton opponentId={friendTargetId} opponentUsername={opponentName} />
        </div>
      )}
    </>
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

/** Loads the release roster once per page and keeps it for every turn. */
const OPTION_NAME_SIZES = [13, 12, 11, 10, 9];
const OPTIONS_RETRY_MS = 3_500;
const OPTIONS_REQUEST_TRIES = 4;

// A long surname must not wrap in the middle: the text shrinks until every word fits on a line.
function OptionName({ name }: { name: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    let fittedWidth = -1;
    const fit = () => {
      if (node.clientWidth === fittedWidth) return;
      fittedWidth = node.clientWidth;
      node.style.overflowWrap = 'normal';
      for (const size of OPTION_NAME_SIZES) {
        node.style.fontSize = `${size}px`;
        if (node.scrollWidth <= node.clientWidth) return;
      }
      node.style.fontSize = '11px';
      node.style.overflowWrap = 'anywhere';
    };
    fit();
    let live = true;
    void document.fonts?.ready.then(() => {
      if (!live) return;
      fittedWidth = -1;
      fit();
    });
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    observer?.observe(node);
    return () => {
      live = false;
      observer?.disconnect();
    };
  }, [name]);

  return (
    <span ref={ref} className="min-w-0 flex-1 font-poppins text-[13px] font-bold leading-tight text-white">
      {name}
    </span>
  );
}

const LOCALIZED_NAME_LOCALES = new Set<string>(['ka', 'ru', 'el']);

function useGridTypeaheadRoster(enabled = true): GridTypeaheadPreparedPlayer[] {
  const [roster, setRoster] = useState<GridTypeaheadPreparedPlayer[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let timerId: number | null = null;
    // An empty roster means the fetch failed with nothing stored (typically a
    // session still being recovered); the loader does not cache that, so a
    // few spaced retries pick it up without a remount.
    const attempt = (retriesLeft: number) => {
      void loadGridTypeaheadRoster().then((players) => {
        if (cancelled) return;
        if (players.length > 0) setRoster(players);
        else if (retriesLeft > 0) timerId = window.setTimeout(() => attempt(retriesLeft - 1), 4_000);
      });
    };
    attempt(3);
    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [enabled]);
  return roster;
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
  reportableAttempt,
  alreadyReported = false,
  onReport,
  onCancel,
  roster: rosterOverride,
  choice,
  prefersTyping: givenPrefersTyping,
  onPrefersTypingChange,
  sheetNotice,
  checkMessage,
  portalSheet = false,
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
  reportableAttempt?: string | null;
  alreadyReported?: boolean;
  onReport?: (attemptId: string) => void;
  onCancel?: () => void;
  /** Training: a fixed roster for the suggestions instead of the fetched one (guests have no session to fetch with). */
  roster?: GridTypeaheadPreparedPlayer[];
  /**
   * Pick-from-four: the footballers offered for the selected cell (undefined while they load, null when the cell
   * has none to offer, which falls back to typing). Absent in a match that is typed only.
   */
  choice?: { options: FootballGridOption[] | null | undefined; onPick: (option: FootballGridOption) => void };
  /** Same phone: the panel is rebuilt for each player, so the screen keeps each one's "type it instead". */
  prefersTyping?: boolean;
  onPrefersTypingChange?: (value: boolean) => void;
  /** Said inside the open sheet, where the player is looking (a name that could be several footballers). */
  sheetNotice?: string | null;
  checkMessage?: string;
  /** The panel sits in a blurred or scrolling box, which would hold the fixed sheet inside it: draw it on the page. */
  portalSheet?: boolean;
}) {
  const copy = FOOTBALL_GRID_COPY[locale];
  // The player may always type instead; the choice is remembered for the rest of the match.
  const [ownPrefersTyping, setOwnPrefersTyping] = useState(false);
  const prefersTyping = givenPrefersTyping ?? ownPrefersTyping;
  const setPrefersTyping = (value: boolean) => {
    setOwnPrefersTyping(value);
    onPrefersTypingChange?.(value);
  };
  const picking = Boolean(choice) && !prefersTyping && choice?.options !== null;
  const fetchedRoster = useGridTypeaheadRoster(rosterOverride === undefined);
  const roster = rosterOverride ?? fetchedRoster;
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const [suggestionsDismissed, setSuggestionsDismissed] = useState(false);
  const suggestions = useMemo(() => (
    pending || suggestionsDismissed || picking ? [] : searchGridPlayers(roster, answer, locale, 6)
  ), [roster, answer, locale, pending, suggestionsDismissed, picking]);

  // Picking a suggestion FILLS the box; the player still presses submit. The
  // list spans the whole roster (it cannot be filtered to the cell's valid
  // answers without handing out the answers), so auto-submitting turned a
  // mistaken tap into an instantly spent turn — "Neymar" is one keystroke away
  // on an Arsenal x France cell.
  const pickSuggestion = (index: number) => {
    const suggestion = suggestions[index];
    if (!suggestion) return;
    const text = localizedPlayerName(locale, suggestion.nameEn, suggestion);
    setSuggestionsDismissed(true);
    setHighlightIndex(-1);
    onAnswerChange(text);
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
      setHighlightIndex((current) => (current + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightIndex((current) => (current <= 0 ? suggestions.length - 1 : current - 1));
    } else if (event.key === 'Enter' && highlightIndex >= 0) {
      event.preventDefault();
      pickSuggestion(highlightIndex);
    } else if (event.key === 'Escape') {
      event.preventDefault(); // consumed here: the sheet (and the training's skip) must not also react
      setSuggestionsDismissed(true);
      setHighlightIndex(-1);
    }
  };
  const selectedRow = selectedCell === null ? null : state.board.rows[Math.floor(selectedCell / 3)];
  const selectedColumn = selectedCell === null ? null : state.board.columns[selectedCell % 3];
  const cellPicked = selectedCell !== null && Boolean(selectedRow) && Boolean(selectedColumn);
  // The form no longer remounts per cell, so refocus the box on every pick.
  const answerInputRef = useRef<HTMLInputElement | null>(null);
  const optionsRef = useRef<HTMLDivElement | null>(null);
  const optionsReady = Boolean(choice?.options);
  // Keyboard focus follows the sheet: the box when typing, the options when picking.
  useEffect(() => {
    if (!isMyTurn || !cellPicked) return;
    if (!picking) answerInputRef.current?.focus();
    else optionsRef.current?.focus();
  }, [cellPicked, isMyTurn, picking, selectedCell]);
  // The four arriving moves focus onto the first of them, but only while the player is picking: someone who
  // chose to type keeps their place.
  useEffect(() => {
    if (!isMyTurn || !cellPicked || !picking || !optionsReady) return;
    optionsRef.current?.querySelector<HTMLButtonElement>('button:not([disabled])')?.focus();
  }, [cellPicked, isMyTurn, optionsReady, picking, selectedCell]);
  // iOS lays fixed elements against the layout viewport, so the on-screen
  // keyboard would cover the sheet's buttons; track the visual viewport instead.
  const [visualBox, setVisualBox] = useState<{top:number;height:number} | null>(null);
  useEffect(() => {
    const viewport = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!viewport || !(isMyTurn && cellPicked)) return;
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
  }, [cellPicked, isMyTurn]);

  const criterionLabel = (criterion: FootballGridCriterionView) => (
    localizedCriterionLabel(criterion, locale)
  );

  const sheet = (
      <AnimatePresence>
        {isMyTurn && cellPicked && selectedRow && selectedColumn && (
          <motion.div
            key="answer-sheet"
            className="fixed inset-x-0 top-0 z-[100] flex items-end justify-center sm:items-center"
            style={visualBox ?? {bottom:0}}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onKeyDown={(event) => {
              // Escape closes the sheet once the suggestion list is already gone.
              if (composingAnswer(event)) return;
              if (event.key === 'Escape' && suggestions.length === 0) { event.preventDefault(); onCancel?.(); }
            }}
          >
            <button type="button" aria-label={copy.cancelPick} onClick={onCancel} className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" />
            <motion.form
              role="dialog"
              aria-modal="true"
              onSubmit={(event) => { if (!cellPicked) { event.preventDefault(); return; } onSubmit(event); }}
              initial={{ y: 48, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 48, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              className={cn(
                'relative max-h-full overflow-y-auto w-full max-w-md rounded-t-3xl border-t-2 bg-surface-card px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-4 shadow-2xl shadow-black/50 sm:rounded-3xl sm:border-2 sm:pb-4',
                feedback === 'wrong' || feedback === 'already_used' ? 'border-brand-red/70' : 'border-white/15',
              )}
            >
              {checkMessage && <CheckStatus message={checkMessage} />}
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
              {picking && (
                <div ref={optionsRef} tabIndex={-1} className="mt-3 outline-none" data-grid-anchor="options">
                  <p className="text-center font-poppins text-[11px] font-bold uppercase tracking-wide text-white/60">
                    {choice?.options ? copy.pickOne : copy.loadingOptions}
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {(choice?.options ?? Array.from({ length: 4 }, () => null)).map((option, index) => (
                      <button
                        key={option?.playerId ?? `loading-${index}`}
                        type="button"
                        disabled={!option || pending}
                        onClick={() => { if (option) choice?.onPick(option); }}
                        className="flex min-h-[4.25rem] min-w-0 items-center gap-2 rounded-xl border-2 border-white/10 bg-white/[0.04] px-2 py-2 text-left transition-colors hover:border-brand-cyan/60 hover:bg-brand-cyan/[0.08] disabled:opacity-50"
                      >
                        {option ? (
                          <>
                            <FootballGridPortrait source={option.imageUrl} playerId={option.playerId} className="size-8 shrink-0 min-[360px]:size-9 min-[400px]:size-10" />
                            <OptionName name={localizedPlayerName(locale, option.name, option)} />
                          </>
                        ) : (
                          <span className="mx-auto h-3 w-2/3 animate-pulse rounded-full bg-white/10" />
                        )}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPrefersTyping(true)}
                    className="mt-3 w-full text-center font-poppins text-xs font-bold text-white/60 underline decoration-white/25 underline-offset-4"
                  >
                    {copy.typeInstead}
                  </button>
                </div>
              )}
              {!picking && choice && choice.options !== null && (
                <button
                  type="button"
                  onClick={() => setPrefersTyping(false)}
                  className="mt-3 w-full text-center font-poppins text-xs font-bold text-white/60 underline decoration-white/25 underline-offset-4"
                >
                  {copy.showOptions}
                </button>
              )}
              {sheetNotice && (
                <p role="status" data-grid-anchor="sheet-notice" className="mt-3 text-center font-poppins text-xs font-bold text-brand-yellow">{sheetNotice}</p>
              )}
              <input
                ref={answerInputRef}
                data-grid-anchor="answer-input"
                autoFocus={!picking}
                hidden={picking}
                value={answer}
                onChange={(event) => handleAnswerChange(event.target.value)}
                onKeyDown={handleAnswerKeyDown}
                placeholder={copy.answerPlaceholder}
                maxLength={100}
                {...answerInputProps}
                role="combobox"
                aria-expanded={suggestions.length > 0}
                aria-controls="grid-typeahead-listbox"
                className="mt-3 h-12 w-full rounded-xl border-none bg-brand-blue px-3 text-base font-bold text-white outline-none placeholder:text-white/60"
                style={locale === 'ar' ? { textAlign: 'right' } : undefined}
              />
              <ul
                id="grid-typeahead-listbox"
                role="listbox"
                className={cn('mt-2 max-h-[min(14rem,23dvh)] overflow-y-auto rounded-xl bg-white/[0.04]', suggestions.length === 0 && 'hidden')}
              >
                {suggestions.map((suggestion, index) => (
                  <li key={suggestion.id} role="option" aria-selected={index === highlightIndex}>
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => pickSuggestion(index)}
                      onMouseEnter={() => setHighlightIndex(index)}
                      className={cn(
                        'flex w-full items-baseline justify-between gap-2 border-b border-white/5 px-3 py-3 text-start last:border-b-0',
                        index === highlightIndex ? 'bg-brand-blue/40' : 'hover:bg-white/5',
                      )}
                    >
                      <span className="min-w-0 whitespace-normal [overflow-wrap:anywhere] font-poppins text-sm font-bold text-white">
                        {localizedPlayerName(locale, suggestion.nameEn, suggestion)}
                      </span>
                      {localizedPlayerName(locale, suggestion.nameEn, suggestion) !== suggestion.nameEn && (
                        <span className="shrink-0 font-poppins text-[10px] font-semibold text-white/40">{suggestion.nameEn}</span>
                      )}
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
                {!picking && (
                  <button
                    type="submit"
                    data-grid-anchor="submit"
                    disabled={!answer.trim() || pending}
                    className="h-12 flex-[1.4] rounded-xl bg-brand-green font-poppins text-xs font-black uppercase tracking-wide text-white transition-colors hover:bg-brand-green-deep disabled:opacity-50"
                  >
                    {pending ? <LoaderCircle className="mx-auto size-5 animate-spin" /> : copy.submit}
                  </button>
                )}
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
  );
  return (
    <div className="mt-3 flex-1">
      <AnimatePresence mode="wait">
        {!isMyTurn ? (
          <motion.div
            key="opponent-turn"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            // Gone at once when the turn comes back: a fade here kept "Opponent is thinking" up under "Your turn".
            exit={{ opacity: 0, transition: { duration: 0 } }}
            className="rounded-2xl border-2 border-brand-red-soft/30 bg-brand-red-soft/[0.06] p-3 text-center"
          >
            <span className="inline-flex items-baseline font-poppins text-sm font-black uppercase tracking-wide text-brand-red-soft">
              <span aria-hidden>{copy.opponentThinking.replace(/[….]+$/, '')}</span>
              <ThinkingDots />
              <span className="sr-only">{copy.opponentThinking}</span>
            </span>
          </motion.div>
        ) : (
          <motion.div key="my-turn" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center">
            {!cellPicked && (
              <p className="font-poppins text-[11px] font-bold uppercase tracking-wide text-white/60">{copy.tapCellHint}</p>
            )}
            <div className="mt-2 min-h-4 font-poppins text-[11px] font-bold">
              {feedback === 'correct' && <span className="text-brand-green-light"><Check className="mr-1 inline size-3.5" />{copy.correct}</span>}
              {feedback === 'wrong' && <span className="text-brand-red-soft">{copy.wrong}</span>}
              {feedback === 'ambiguous' && <span className="text-brand-yellow">{copy.ambiguous}</span>}
              {feedback === 'already_used' && <span className="text-brand-red-soft">{copy.alreadyUsed}</span>}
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
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-surface-page-alt bg-cover bg-center bg-no-repeat px-5 py-10 text-white" style={GRID_BACKGROUND_STYLE}>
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
}: {
  kind: 'auth' | 'unavailable' | 'loading';
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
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
      </div>
    </main>
  );
}

export function PhaseOverlay({ state, remaining, copy, selfDisconnected = false }: { state: FootballGridState; remaining: number; copy: FootballGridCopy; selfDisconnected?: boolean }) {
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
          <span className="font-poppins text-sm font-black uppercase tracking-wide text-white">{title}</span>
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
  if (!note || !series || (state.completionReason !== 'board_dead' && state.completionReason !== 'draw_agreed')) return note;
  return `${GRID_REVIEW_COPY[locale].lastBoard}${labelColon(locale)} ${note}`;
}

export function FootballGridFlowScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale, t } = useLocale();
  const copy = FOOTBALL_GRID_COPY[locale];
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
  const packParam = searchParams?.get('pack') ?? null;
  const theme = ['european', 'england', 'spain', 'italy', 'germany', 'france', 'brazil', 'turkey', 'argentina', 'georgia'].includes(packParam ?? '')
    ? packParam!
    : 'european';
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

  const grid = useRealtimeFootballGrid({
    holdCompletionAck: showingWinLine,
    enabled: principal.kind !== 'none',
    selfUserId,
    locale,
    theme,
    // A `source` query never authorizes matchmaking: guests only ever arrive from
    // a room — or, for "Play now", start a practice bot match the server gates.
    autoStart: (source === 'matchmaking' && principal.kind === 'member') || practiceBot,
    startMode: practiceBot ? 'practice_bot' : 'queue',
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
    enabled: authStatus === 'authenticated',
  });
  const connectionHealth = useRealtimeConnectionHealth();
  const connectionDegraded =
    connectionHealth.phase === 'reconnecting' || connectionHealth.phase === 'disconnected' || connectionHealth.phase === 'error';
  const [selectedCell, setSelectedCell] = useState<number | null>(null);
  const [answer, setAnswer] = useState('');
  const [showQuit, setShowQuit] = useState(false);
  // The match this player has already seen the showdown intro for.
  // Grid settles once per series, under its series id, even for a one-board series.
  const finishedSeries = grid.completed?.series ?? grid.series;
  const gridRank = useRankResult(grid.completed && (!finishedSeries || finishedSeries.finished)
    ? finishedSeries?.seriesId ?? grid.completed.matchId : null, SEASON_3_ENABLED && source === 'matchmaking', 'grid');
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
  const remaining = useRemaining(
    grid.state?.turnDeadlineAt ?? grid.state?.phaseDeadlineAt ?? grid.state?.reconnectDeadlineAt ?? null,
    grid.serverTimeOffsetMs,
    checking !== null,
    checking?.startedAt,
  );
  // While a "Prove it" challenge is being decided nobody is on the clock to answer.
  const isMyTurn = Boolean(grid.state?.phase === 'turn' && grid.state.currentPlayerUserId === selfUserId && !challengeOpen(grid.state));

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

  // Pick-from-four: ask for the open cell's options whenever they are missing for this turn. A cell left selected
  // from an earlier turn reopens its sheet on the next one, and that turn has its own four.
  const optionsTurn = grid.state?.settings?.answerMode === 'choice' && isMyTurn ? grid.state.turnNumber : null;
  const optionsKnown = Boolean(
    grid.options && grid.state && selectedCell !== null
    && grid.options.matchId === grid.state.matchId && grid.options.turnNumber === grid.state.turnNumber
    && selectedCell in grid.options.byCell,
  );
  const requestOptions = grid.actions.requestOptions;
  useEffect(() => {
    if (optionsTurn === null || selectedCell === null || optionsKnown) return;
    requestOptions(selectedCell);
    // A reply lost to a dropped connection would leave the sheet loading: ask again a few times.
    let asked = 1;
    const again = window.setInterval(() => {
      if (asked >= OPTIONS_REQUEST_TRIES) { window.clearInterval(again); return; }
      asked += 1;
      requestOptions(selectedCell);
    }, OPTIONS_RETRY_MS);
    return () => window.clearInterval(again);
  }, [optionsKnown, optionsTurn, requestOptions, selectedCell]);

  const handleCancel = () => {
    grid.actions.cancelSearch();
    router.push('/play');
  };
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (selectedCell === null) return;
    if (grid.actions.submitAnswer(selectedCell, answer)) {
      statsRef.current.answers += 1;
      setAnswer('');
    }
  };
  const handlePass = () => {
    if (grid.actions.pass()) statsRef.current.passes += 1;
  };
  const handleFindNew = () => {
    setSelectedCell(null);
    setAnswer('');
    grid.actions.startSearch();
  };

  // A guest with nothing to attach to (direct /tic-tac-toe visit, expired
  // match) has no search to run: back to the friend hub instead of an idle
  // search screen. The grace period lets a reload's grid:state snapshot land.
  const guestIdle = principal.kind === 'guest' && !practiceBot && !grid.state && !grid.completed && grid.search.state === 'idle' && !grid.error;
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

  if (!grid.state && !grid.completed) {
    if (grid.error && grid.search.state === 'idle') {
      const unavailable = grid.error.code === 'GRID_UNAVAILABLE' || grid.error.code === 'GRID_QUEUE_UNAVAILABLE';
      return (
        <FootballGridNoticeScreen
          kind="unavailable"
          title={unavailable ? copy.unavailable : grid.error.message}
          body={unavailable ? copy.unavailableBody : undefined}
          actionLabel={copy.retry}
          onAction={grid.actions.startSearch}
        />
      );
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
  if (grid.state && (grid.state.phase === 'handoff' || grid.state.phase === 'loading' || (grid.state.phase === 'countdown' && !boardRevealing))) {
    const firstGame = (grid.series?.gameIndex ?? 1) === 1;
    if (firstGame && grid.opponent && showdownMatchId !== grid.state.matchId) {
      const opponent = grid.opponent;
      const matchId = grid.state.matchId;
      if (SEASON_3_ENABLED) return (
        <GridShowdown matchId={matchId} rated={source === 'matchmaking'} selfUserId={selfUserId} opponent={opponent}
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
        />
      );
    }
    return (
      <FriendlyStage players={stagePlayers}>
        {/* The pre-board screens froze silently when the transport dropped
            (observed: countdown stuck at 1) — surface the drop here too. */}
        {connectionDegraded && (
          <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center">
            <div role="status" aria-live="polite" className="flex items-center gap-2 rounded-full bg-black/70 px-4 py-1.5 shadow-lg backdrop-blur-sm">
              <LoaderCircle className="size-3.5 animate-spin text-brand-yellow" aria-hidden="true" />
              <span className="font-poppins text-[11px] font-black uppercase tracking-wide text-white">{copy.reconnectingStrip}</span>
            </div>
          </div>
        )}
        {/* Ranked's kickoff gate: tier-framed avatars with ready ticks, 5 s puck. */}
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
          playerRankPoints={player.rankPoints ?? null}
          opponentRankPoints={grid.opponent?.rp ?? null}
          playerReady={grid.state.phase === 'countdown' || Boolean(grid.state.players.find((p) => p.userId === selfUserId)?.ready)}
          opponentReady={grid.state.phase === 'countdown' || Boolean(grid.state.players.find((p) => p.userId !== selfUserId)?.ready)}
          className={cn(
            "w-full bg-surface-page-alt bg-[url('/assets/bg-pattern.webp')] bg-cover bg-center bg-no-repeat",
            SEASON_3_ENABLED && stagePlayers.length === 2 ? "h-full min-h-0" : "h-dvh min-h-dvh",
          )}
        />
      </FriendlyStage>
    );
  }

  if (!showingWinLine && grid.completed && grid.state?.phase === 'terminal' && grid.lastGameResult && grid.lastGameResult.matchId === grid.completed.matchId) {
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

  if (!showingWinLine && grid.completed && grid.state?.phase === 'terminal') {
    const won = grid.state.winnerUserId === selfUserId;
    const draw = !grid.state.winnerUserId;
    const seriesDone = grid.completed.series?.finished && grid.completed.series.format !== 'single' ? grid.completed.series : null;
    const myClaims = seriesDone
      ? (selfUserId ? seriesDone.wins[selfUserId] ?? 0 : 0)
      : grid.state.claims.filter((claim) => claim.claimantUserId === selfUserId).length;
    const theirClaims = seriesDone
      ? (grid.opponent ? seriesDone.wins[grid.opponent.id] ?? 0 : 0)
      : grid.state.claims.length - myClaims;
    const rematchPending = grid.rematch?.status === 'pending';
    const accepted = Boolean(grid.rematch?.acceptedUserIds.includes(selfUserId));
    return (
      <FriendlyStage players={stagePlayers} winner={grid.state.winnerUserId ?? null}>
      <main className="min-h-dvh overflow-y-auto bg-surface-page-alt bg-cover bg-center bg-no-repeat px-5 py-10 text-white" style={GRID_BACKGROUND_STYLE}>
        <div className="mx-auto max-w-3xl text-center font-poppins">
          <div className="mx-auto max-w-xl">
          <GridResultHero
            copy={copy}
            title={completionTitle(grid.state.completionReason, won, draw, copy, grid.completed.series, selfUserId)}
            tone={seriesDone
              ? (!seriesDone.winnerUserId ? 'draw' : seriesDone.winnerUserId === selfUserId ? 'win' : 'loss')
              : won ? 'win' : draw ? 'draw' : 'loss'}
            note={resultNote(grid.state, won, draw, copy, locale, Boolean(seriesDone))}
            scoreLabel={seriesDone ? GRID_REVIEW_COPY[locale].boardsWon : null}
            selfName={player.username}
            selfCustomization={player.avatarCustomization ?? { base: player.avatar }}
            opponentName={grid.opponent?.username ?? copy.opponent}
            opponentCustomization={grid.opponent?.avatarCustomization ?? { base: grid.opponent?.avatarUrl ?? undefined }}
            friendTargetId={gridFriendTarget(grid.state, grid.opponent, selfUserId,
              principal.kind === 'member' && source === 'matchmaking' && grid.capabilities?.canAddFriend === true)}
            myScore={myClaims}
            theirScore={theirClaims}
          />
          {gridRank && <RankResultPanel className="mx-auto my-4 max-w-md" result={gridRank} locale={locale} returnTo="/tic-tac-toe" />}
          {grid.completed.rewards && (
            <GridRewardChips
              xp={grid.completed.rewards.xp}
              tp={grid.completed.rewards.tp ?? 0}
              coins={gridRank?.state === 'settled' && gridRank.coins ? 0 : grid.completed.rewards.coins}
            />
          )}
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
            {rematchPending && (
              <button type="button" disabled={accepted} onClick={grid.actions.acceptRematch} className="w-full rounded-2xl bg-brand-green px-6 py-4 font-black uppercase text-white transition-colors hover:bg-brand-green-deep disabled:opacity-60">
                {accepted ? copy.waitingRematch : copy.rematch}
              </button>
            )}
            {/* Hide "find new" while a rematch window is live or the series
                has already started its next match, so a public search cannot
                race the pending rematch handoff. */}
            {(source === 'matchmaking' || practiceBot) && (!grid.rematch || grid.rematch.status === 'declined' || grid.rematch.status === 'expired') && (
              <button type="button" onClick={handleFindNew} className="w-full rounded-2xl bg-brand-green px-6 py-4 font-black uppercase text-white transition-colors hover:bg-brand-green-deep">{copy.newOpponent}</button>
            )}
            {rematchPending && !accepted && <button type="button" onClick={grid.actions.declineRematch} className="w-full rounded-2xl border border-white/15 px-6 py-4 font-bold text-white/70">{copy.declineRematch}</button>}
            {source === 'friend_lobby' && !rematchPending && (
              <button type="button" onClick={() => { grid.actions.clear(); router.push('/play/friend'); }} className="w-full rounded-2xl bg-brand-blue px-6 py-4 font-bold text-white">{t('friendHub.title')}</button>
            )}
            <GuestResultsCta />
            <button type="button" onClick={() => { grid.actions.clear(); router.push('/play'); }} className="w-full rounded-2xl border border-white/15 px-6 py-4 font-bold text-white/70">{copy.backToPlay}</button>
          </div>
        </div>
      </main>
      </FriendlyStage>
    );
  }

  const state = grid.state;
  if (!state) return null;
  const feedback = grid.commandResult?.outcome;
  const reportableAttempt = grid.commandResult?.attemptId ?? null;
  const alreadyReported = Boolean(reportableAttempt && grid.reportedAttemptIds.includes(reportableAttempt));
  const selectedCellIsClaimed = selectedCell !== null && state.claims.some((claim) => claim.cellIndex === selectedCell);
  // Options belong to one turn: an answer for an earlier turn of this match is never shown.
  const cellOptions = grid.options && grid.options.matchId === state.matchId && grid.options.turnNumber === state.turnNumber
    ? grid.options
    : null;
  const hud = (
        <GridHud
          selfRankPoints={player.rankPoints ?? null}
          opponentRankPoints={grid.opponent?.rp ?? null}
          state={state}
          series={grid.series}
          selfUserId={selfUserId}
          selfName={player.username}
          selfCustomization={player.avatarCustomization ?? { base: player.avatar }}
          opponent={grid.opponent}
          remaining={remaining}
          isMyTurn={isMyTurn}
          copy={copy}
          pendingCommand={commandBusy}
          myOfferPending={state.drawOffer?.byUserId === selfUserId}
          onSkip={handlePass}
          onOfferDraw={() => { grid.actions.offerDraw(); }}
        />
  );
  const drawOffer = (
        <AnimatePresence>
          {state.drawOffer && state.drawOffer.byUserId !== selfUserId && state.phase === 'turn' && (
            <DrawOfferPrompt key="draw-offer" copy={copy} pending={commandBusy} onRespond={(accept) => { grid.actions.respondToDraw(accept); }} />
          )}
        </AnimatePresence>
  );
  const boardFor = (shown: FootballGridState) => (
    <MatchBoard state={shown} selfUserId={selfUserId} locale={locale} selectedCell={selectedCell} onSelect={(cell) => { statsRef.current.selections += 1; setSelectedCell(cell); setAnswer(''); grid.actions.clearCommandFeedback(); }} />
  );
  const panels = (
    <>
          {state.phase !== 'terminal' && <FootballGridTurnPanel
            state={state}
            locale={locale}
            isMyTurn={isMyTurn}
            checkMessage={checkCopy ? [checkCopy.sending, checkCopy.clockPaused].join(' ') : undefined}
            selectedCell={selectedCellIsClaimed ? null : selectedCell}
            answer={answer}
            onAnswerChange={setAnswer}
            onSubmit={handleSubmit}
            onCancel={() => { setSelectedCell(null); setAnswer(''); }}
            pending={commandBusy}
            feedback={feedback}
            reportableAttempt={reportableAttempt}
            alreadyReported={alreadyReported}
            onReport={grid.actions.reportMissingAnswer}
            choice={state.settings?.answerMode === 'choice' ? {
              options: selectedCell !== null ? cellOptions?.byCell[selectedCell] : undefined,
              onPick: (option) => {
                if (selectedCell !== null && grid.actions.submitAnswer(selectedCell, option.name, option.playerId)) statsRef.current.answers += 1;
              },
            } : undefined}
          />}
          <ProveItButton state={state} selfUserId={selfUserId} locale={locale} pending={commandBusy} onCall={() => { grid.actions.callChallenge(); }} />
          <GridRulesPanel board={state.board} locale={locale} />
        {grid.error && <div className="mt-3 rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-center text-xs font-bold text-red-200">{grid.error.message}</div>}
    </>
  );
  const strips = (
    <>
          {/* Non-blocking transport warning during live play (auction parity):
              the paused overlay only appears once the SERVER pauses the match,
              which lags the local drop — this strip covers that gap. */}
          {connectionDegraded && state.phase !== 'paused' && (
            <div className="pointer-events-none absolute inset-x-0 top-2 z-40 flex justify-center">
              <div role="status" aria-live="polite" className="flex items-center gap-2 rounded-full bg-black/70 px-4 py-1.5 shadow-lg backdrop-blur-sm">
                <LoaderCircle className="size-3.5 animate-spin text-brand-yellow" aria-hidden="true" />
                <span className="font-poppins text-[11px] font-black uppercase tracking-wide text-white">{copy.reconnectingStrip}</span>
              </div>
            </div>
          )}
          <PhaseOverlay state={state} remaining={remaining} copy={copy} selfDisconnected={connectionDegraded} />
          {/* A typed answer the list did not know is being checked: both players see it, both clocks wait. */}
          <AnimatePresence>
            {checking && checkCopy && (
              // Above the answer sheet (z-[100]): the mover's sheet stays open while the answer is checked.
              <div key="live-check" className="pointer-events-none fixed inset-0 z-[110] grid place-items-center px-4">
                <AnswerCheck text={checking.typed ?? ''} copy={checkCopy} />
              </div>
            )}
          </AnimatePresence>
          <GridChallengeOverlay
            state={state}
            selfUserId={selfUserId}
            rivalName={grid.opponent?.username ?? copy.opponent}
            remaining={remaining}
            locale={locale}
            pending={commandBusy}
            onCall={() => { grid.actions.callChallenge(); }}
            onWaive={() => { grid.actions.waiveChallenge(); }}
            onPick={(question, pick) => grid.actions.pickChallenge(question, pick)}
          />
          <GridChallengeResult state={state} locale={locale} serverTimeOffsetMs={grid.serverTimeOffsetMs} />
    </>
  );
  const chrome = (
    <>
      <AuctionLeaveControl ariaLabel={copy.quit} onClick={() => setShowQuit(true)} />
      <AuctionAudioControl />
      <QuitMatchModal open={showQuit} onOpenChange={setShowQuit} onConfirm={() => { setShowQuit(false); grid.actions.forfeit(); }} description={copy.quit} />
    </>
  );
  if (SEASON_3_ENABLED) {
    const resolved = grid.turnResolved;
    const wall: GridMiss | null = resolved && resolved.matchId === state.matchId && (resolved.outcome === 'wrong' || resolved.outcome === 'already_used' || resolved.outcome === 'timeout')
      ? { key: `${resolved.matchId}:${resolved.state.stateVersion}`, userId: resolved.actorUserId, cell: resolved.outcome === 'timeout' ? null : resolved.cellIndex }
      : null;
    return (
      <LiveGridStage
        me={{ name: player.username, look: player.avatarCustomization ?? { base: player.avatar } }}
        rival={{ name: grid.opponent?.username ?? copy.opponent, look: grid.opponent?.avatarCustomization ?? { base: grid.opponent?.avatarUrl ?? undefined }, items: grid.opponent?.items }}
        state={state}
        selfUserId={selfUserId}
        locale={locale}
        selectedCell={selectedCellIsClaimed ? null : selectedCell}
        miss={wall}
        tense={state.phase === 'turn' && remaining > 0 && remaining <= 5_000}
        header={<div className="mx-auto w-full max-w-[28rem] px-2 pt-1">{hud}{drawOffer}</div>}
        board={boardFor}
        foot={panels}
        overlay={<>{strips}{chrome}</>}
      />
    );
  }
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
          {showingWinLine && winLine && <GridWinLine cells={winLine} tone={state.winnerUserId === selfUserId ? 'self' : 'rival'} />}
        </div>
        {panels}
        {strips}
        </div>
      </MiniGameShell>
      {chrome}
    </>
  );
}
