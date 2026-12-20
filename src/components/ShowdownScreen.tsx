"use client";

import Image from 'next/image';
import { QueryClientContext } from '@tanstack/react-query';
import { useContext, useEffect, type ReactNode } from 'react';
import { Wifi } from 'lucide-react';
import { motion } from 'motion/react';
import { CardRig } from "@/features/card-animations/CardFigure";
import { PORTRAIT_POSE } from "@/features/card-animations/moves";
import { AvatarPreview } from '@/components/AvatarPreview';
import { CountryFlag } from '@/components/CountryFlag';
import { useLocale } from '@/contexts/LocaleContext';
import type { MessageKey } from '@/lib/i18n/messages';
import { useUserPreferences } from '@/lib/preferences/userPreferences';
import { useRealtimeConnectionHealth } from '@/lib/realtime/connection-health';
import type { AvatarCustomization } from '@/types/game';
import { getTierAccent, getTierFrameSrc } from '@/utils/tierVisuals';
import { getClub } from '@/lib/clubs';
import { normalizeCountryCode } from '@/lib/geo/countryCode';
import { useIsMobile } from '@/hooks/useMobile';
import { cn } from '@/lib/utils';
import { useOwnedBall } from '@/features/zone-match/api/zoneItems';
import { SEASON_3_ENABLED } from '@/lib/config';
import { useHideRank } from '@/contexts/HideRankContext';
import { CrestDisc } from '@/components/shared/CrestDisc';

// Standing avatar character displayed inside its tier rank frame. The frame IS
// the card; the flag sits top-left and the club badge top-right, both inside
// the frame. The character stands in the frame's body.
function FramedAvatar({
  ballId,
  frameSrc,
  customization,
  countryCode,
  club,
  width,
  mirror,
  className,
  renderCharacter,
}: {
  ballId?: string | null;
  frameSrc: string;
  customization: AvatarCustomization;
  countryCode?: string | null;
  club?: ReturnType<typeof getClub>;
  width: number;
  mirror?: boolean;
  className?: string;
  renderCharacter?: RenderCharacter;
}) {
  const frameW = width;
  // Match the actual rank-frame PNG canvas aspect (~h/w 1.58) so the character
  // and badge overlays don't drift across screen sizes.
  const frameH = Math.round(frameW * 1.58);
  const chipW = Math.round(frameW * 0.22);
  return (
    <div className={cn('relative', className)} style={{ width: frameW, height: frameH }}>
      {/* Frame — the card backdrop (solid artwork, sits behind everything) */}
      <Image
        src={frameSrc}
        alt=""
        width={frameW}
        height={frameH}
        className="absolute inset-0 z-0 h-full w-full object-contain pointer-events-none"
      />
      {/* Character — ON TOP of the frame, centered in the frame body */}
      {renderCharacter || SEASON_3_ENABLED ? (
        // A full-body character stands on the card's lower edge, head into the top.
        <div className={cn('absolute inset-x-0 bottom-[9%] top-[12%] z-10 flex items-end justify-center', mirror && '-scale-x-100')}>
          {renderCharacter
            ? renderCharacter(customization, Math.round(frameW * 0.6))
            : <CardRig frame={PORTRAIT_POSE} ballId={ballId ?? null} customization={customization} style={{ width: Math.round(frameW * 0.6) }} />}
        </div>
      ) : (
        <div className="absolute inset-x-0 bottom-[8%] top-[22%] z-10 flex items-center justify-center overflow-hidden">
          <AvatarPreview
            customization={customization}
            width={Math.round(frameW * 0.64)}
            className={cn(mirror && '-scale-x-100')}
          />
        </div>
      )}
      {/* Flag — top-left, plain rectangular chip */}
      {countryCode && (
        <div
          className="absolute left-[11%] top-[12%] z-20 overflow-hidden rounded-[3px] shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
          style={{ width: chipW, height: Math.round(chipW * 0.67) }}
        >
          <CountryFlag
            code={countryCode}
            className="!h-full !w-full"
            style={{ backgroundSize: 'cover', backgroundPosition: 'center' }}
          />
        </div>
      )}
      {/* Club badge — top-right, plain logo (no background), larger than the flag */}
      {club && (
        <div
          className="absolute right-[10%] top-[8%] z-20 flex items-center justify-center"
          style={{ width: Math.round(chipW * 1.25), height: Math.round(chipW * 1.25) }}
        >
          <CrestDisc src={club.logo} alt={club.label} className="size-full shadow-[0_1px_3px_rgba(0,0,0,0.5)]" />
        </div>
      )}
    </div>
  );
}

/** Draws the character in the card instead of the upper-body avatar (e.g. a full-body figure), at `width`. */
export type RenderCharacter = (customization: AvatarCustomization, width: number) => ReactNode;

export type MatchResultLetter = 'W' | 'L' | 'D';

interface ShowdownPlayerInfo {
  ballId?: string | null;
  username: string;
  avatar: string;
  avatarCustomization?: AvatarCustomization | null;
  rankPoints?: number;
  level?: number;
  tier?: string;
  /** Season 3: the player's own placement games so far, while the Elo is hidden (the rank row says which game this is). */
  placement?: { played: number; needed: number };
  country?: string;
  countryCode?: string;
  /** Direct flag emoji from backend (legacy). Prefer `countryCode`. */
  flag?: string;
  /** Persisted favorite club value (the display name stored on the profile). */
  favoriteClub?: string | null;
  /** Last 3 match results, most recent first — used to render a WWL-style form chip strip. */
  recentForm?: MatchResultLetter[];
  /** Connection RTT in milliseconds when known. */
  pingMs?: number | null;
  /** AI opponents borrow a close-to-local ping for display only. */
  isAi?: boolean;
}

interface ShowdownScreenProps {
  playerUsername: string;
  playerAvatar: string;
  opponentUsername: string;
  opponentAvatar: string;
  matchType: 'ranked' | 'friendly';
  onComplete: () => void;
  /** Extended player info for richer display */
  playerInfo?: ShowdownPlayerInfo;
  /** Extended opponent info for richer display */
  opponentInfo?: ShowdownPlayerInfo;
  /** Override outer container classes — used by the dev preview to leave
   *  room for its control panel. Defaults to full-screen centering. */
  wrapperClassName?: string;
  /** Layout orientation:
   *    - `auto` (default) = picks vertical on mobile, horizontal on desktop
   *    - `horizontal` = always side-by-side (production desktop)
   *    - `vertical` = always stacked top-to-bottom (mobile / dev preview)
   */
  variant?: 'horizontal' | 'vertical' | 'auto';
  /** Draw the players with this instead of the upper-body avatar (zone match: the full body). */
  renderCharacter?: RenderCharacter;
}

const poppins = {
  fontFamily: "'Poppins', sans-serif",
  fontWeight: 600,
  letterSpacing: '0',
  lineHeight: 1,
} as const;

function deriveAiPingMs(playerPingMs: number | null): number | null {
  if (playerPingMs === null) return null;
  return Math.max(12, Math.min(999, Math.round(playerPingMs + 8)));
}

function PingPill({
  pingMs,
  label,
  isVertical,
}: {
  pingMs: number | null;
  label: string;
  isVertical: boolean;
}) {
  const { t } = useLocale();
  if (pingMs === null) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1.12 }}
      title={label}
      className={cn(
        // Brand blue label — matches the in-match blue pills (question counter /
        // timer) rather than the old dark glass chip.
        'mt-2 inline-flex items-center justify-center gap-1.5 rounded-full bg-brand-blue font-poppins font-semibold uppercase tracking-wide tabular-nums text-white shadow-[0_2px_8px_rgba(22,69,255,0.3)]',
        isVertical ? 'h-7 px-3 text-[11px]' : 'h-6 px-2.5 text-[10px] sm:h-7 sm:px-3.5 sm:text-xs',
      )}
    >
      <Wifi className={isVertical ? 'size-3.5' : 'size-3 sm:size-3.5'} />
      <span>{t('common.connectionPingMs', { ms: pingMs })}</span>
    </motion.div>
  );
}

function PlayerSide({
  info,
  side,
  variant = 'horizontal',
  reversed = false,
  showPing = false,
  pingLabel,
  renderCharacter,
}: {
  renderCharacter?: RenderCharacter;
  info: ShowdownPlayerInfo;
  side: 'left' | 'right';
  variant?: 'horizontal' | 'vertical';
  showPing?: boolean;
  pingLabel: string;
  /** When true, render in reverse order (card at bottom, text at top) and
   *  flip the avatar character vertically so the player visually "faces"
   *  the other side. Used by the opponent in the vertical layout so they
   *  appear to look down at the player below. */
  reversed?: boolean;
}) {
  const hideRank = useHideRank();
  const countryCode = normalizeCountryCode(info.countryCode ?? info.country);
  const club = getClub(info.favoriteClub ?? null);
  const tierAccent = info.tier ? getTierAccent(info.tier) : '#FFE500';

  // Opponent (right side) faces the player — flip horizontally per Figma.
  const isOpponent = side === 'right';
  const avatarCustomization = info.avatarCustomization ?? { base: info.avatar || 'avatar-1' };
  const { t } = useLocale();
  const frameSrc = getTierFrameSrc(info.tier ?? 'Academy');
  const tierKey = `tiers.${info.tier}` as MessageKey;
  const tierLabel = info.tier ? (t(tierKey) === tierKey ? info.tier : t(tierKey)) : "";
  const isVertical = variant === 'vertical';

  // Vertical variant enters from top/bottom instead of left/right.
  const enterFrom = isVertical
    ? { y: reversed ? -180 : 180, opacity: 0 }
    : { x: side === 'left' ? -180 : 180, opacity: 0 };
  const enterTo = isVertical ? { y: 0, opacity: 1 } : { x: 0, opacity: 1 };

  // Reference reversed so the prop isn't flagged unused. Both sides now
  // share the same content order (card → stats), so reversed only
  // affects the entrance direction above.
  void reversed;

  return (
    <motion.div
      initial={enterFrom}
      animate={enterTo}
      transition={{ delay: 0.3, type: 'spring', stiffness: 120, damping: 18 }}
      className="flex flex-col items-center"
    >
      {/* Avatar card — 5:6 aspect, character bottom-anchored per Figma.
          Vertical variant sized so two cards + VS divider fit a 700px
          tall mobile viewport without scrolling (card ≈ 160×192, plus
          80px metadata per side + 80px VS area = ~624px). */}
      <motion.div
        initial={{ scale: 0.7 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.5, type: 'spring', stiffness: 200 }}
        className={
          isVertical
            ? "relative flex items-center justify-center"
            : "relative flex w-[150px] sm:w-[250px] md:w-[300px] items-center justify-center"
        }
      >
        {/* Rank-frame avatar — frame is the card; flag + club sit inside it. */}
        {isVertical ? (
          <FramedAvatar
            ballId={info.ballId}
            frameSrc={frameSrc}
            customization={avatarCustomization}
            countryCode={countryCode}
            club={club}
            width={hideRank ? 142 : 108}
            mirror={isOpponent}
            renderCharacter={renderCharacter}
          />
        ) : (
          <>
            <FramedAvatar
              ballId={info.ballId}
              frameSrc={frameSrc}
              customization={avatarCustomization}
              countryCode={countryCode}
              club={club}
              width={150}
              mirror={isOpponent}
              renderCharacter={renderCharacter}
              className="sm:hidden"
            />
            <FramedAvatar
              ballId={info.ballId}
              frameSrc={frameSrc}
              customization={avatarCustomization}
              countryCode={countryCode}
              club={club}
              width={250}
              mirror={isOpponent}
              renderCharacter={renderCharacter}
              className="hidden sm:block md:hidden"
            />
            <FramedAvatar
              ballId={info.ballId}
              frameSrc={frameSrc}
              customization={avatarCustomization}
              countryCode={countryCode}
              club={club}
              width={300}
              mirror={isOpponent}
              renderCharacter={renderCharacter}
              className="hidden md:block"
            />
          </>
        )}
      </motion.div>

      {/* RP pill — bigger top margin in vertical so there's breathing room
          between the avatar card and the start of the stats block. */}
      {info.rankPoints !== undefined && !hideRank && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className={
            isVertical
              ? "mt-1 flex h-8 w-[155px] items-center justify-center rounded-[12px] bg-brand-yellow text-[17px] uppercase text-surface-page"
              : "mt-2 sm:mt-4 flex h-7 w-[100px] items-center justify-center rounded-[10px] bg-brand-yellow text-[12px] uppercase text-surface-page sm:h-12 sm:w-[220px] sm:rounded-[14px] sm:text-[22px] md:w-[260px] md:text-[24px]"
          }
          style={poppins}
        >
          {info.rankPoints} RP
        </motion.div>
      )}

      {/* Username */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className={
          isVertical
            ? "mt-1 max-w-[250px] truncate text-center text-[16px] uppercase text-white"
            : "mt-2 sm:mt-4 max-w-[120px] truncate text-center text-sm uppercase text-white sm:max-w-[260px] sm:text-3xl"
        }
        style={poppins}
      >
        {info.username}
      </motion.div>

      {/* Tier name (replaces the fan-text from the figma) */}
      {info.tier && !hideRank && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.95 }}
          className={
            isVertical
              ? "mt-1 text-[13px] uppercase"
              : "mt-1 text-[11px] uppercase sm:mt-1.5 sm:text-base"
          }
          style={{ ...poppins, color: tierAccent }}
        >
          {tierLabel}
        </motion.div>
      )}

      {/* Recent form — last 3 matches, most recent first */}
      {info.recentForm && info.recentForm.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.05 }}
          className={isVertical ? "mt-2 flex items-center gap-1.5" : "mt-1.5 flex items-center gap-1 sm:mt-2"}
        >
          {info.recentForm.slice(0, 3).map((result, idx) => (
            <span
              key={idx}
              className={`flex items-center justify-center uppercase text-white ${
                isVertical
                  ? 'size-7 rounded-md text-[12px]'
                  : 'size-5 rounded text-[10px] sm:size-7 sm:rounded-md sm:text-[12px]'
              } ${
                result === 'W'
                  ? 'bg-brand-green'
                  : result === 'L'
                    ? 'bg-brand-red'
                    : 'bg-brand-slate'
              }`}
              style={poppins}
              title={result === 'W' ? 'Win' : result === 'L' ? 'Loss' : 'Draw'}
            >
              {result}
            </span>
          ))}
        </motion.div>
      )}
      {showPing && (
        <PingPill
          pingMs={info.pingMs ?? null}
          label={pingLabel}
          isVertical={isVertical}
        />
      )}
    </motion.div>
  );
}

export function ShowdownScreen(props: ShowdownScreenProps) {
  // Standalone training and previews can render without the account query provider.
  const client = useContext(QueryClientContext);
  if (!client || !SEASON_3_ENABLED || props.renderCharacter || props.playerInfo?.ballId !== undefined) {
    return <ShowdownView {...props} />;
  }
  return <AccountShowdown {...props} />;
}

function AccountShowdown(props: ShowdownScreenProps) {
  const ballId = useOwnedBall();
  return <ShowdownView {...props} ownedBall={ballId} />;
}

function ShowdownView({
  ownedBall,
  playerUsername,
  playerAvatar,
  opponentUsername,
  opponentAvatar,
  matchType,
  onComplete,
  playerInfo,
  opponentInfo,
  renderCharacter,
  wrapperClassName = 'min-h-screen',
  variant = 'auto',
}: ShowdownScreenProps & { ownedBall?: string | null }) {
  const { t } = useLocale();
  const { pingIndicatorEnabled } = useUserPreferences();
  const connectionHealth = useRealtimeConnectionHealth();
  useEffect(() => {
    const timer = setTimeout(() => onComplete(), 4500);
    return () => clearTimeout(timer);
  }, [onComplete]);

  // Auto-pick layout: mobile → vertical (stack), desktop → horizontal (side-by-side).
  // Callers can force either via the explicit prop.
  const isMobile = useIsMobile();
  const resolvedVariant = variant === 'auto' ? (isMobile ? 'vertical' : 'horizontal') : variant;

  const playerData: ShowdownPlayerInfo = { ballId: ownedBall, ...playerInfo, username: playerUsername, avatar: playerAvatar };
  const opponentData: ShowdownPlayerInfo = { ...opponentInfo, username: opponentUsername, avatar: opponentAvatar };
  const localPingMs = connectionHealth.rttMs;
  const playerPingMs = playerData.pingMs ?? localPingMs;
  const opponentPingMs = opponentData.pingMs ?? (opponentData.isAi ? deriveAiPingMs(playerPingMs) : null);
  const showdownPlayerData: ShowdownPlayerInfo = { ...playerData, pingMs: playerPingMs };
  const showdownOpponentData: ShowdownPlayerInfo = { ...opponentData, pingMs: opponentPingMs };
  const pingLabel = t('showdown.pingLabel');
  const isRanked = matchType === 'ranked';
  const accentMatch = '#1645FF';
  const isVertical = resolvedVariant === 'vertical';

  // ── Vertical variant — opponent on top with reversed content order
  // (text above card, card just above the VS divider). Player on bottom
  // with normal order (card just below VS, text below). Both upright,
  // nothing rotated — everything reads naturally and the cards "meet"
  // at the VS in the middle. Sized to fit a ~700px tall mobile viewport
  // without scrolling.
  if (isVertical) {
    return (
      <div className={`relative flex flex-col items-center justify-center overflow-hidden bg-surface-page px-4 ${wrapperClassName}`}>
        <div className="relative z-10 flex flex-col items-center justify-center gap-2 py-2 [@media(max-height:640px)]:scale-[0.82]">
          {/* Opponent on top — same content order as the player (card → stats)
              so the stats appear BELOW the avatar on both sides. `reversed`
              only controls the entrance direction (slides in from above). */}
          <PlayerSide
            info={showdownOpponentData}
            side="right"
            variant="vertical"
            reversed
            showPing={pingIndicatorEnabled}
            pingLabel={pingLabel}
            renderCharacter={renderCharacter}
          />

          {/* VS divider */}
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.6, type: 'spring', stiffness: 200, damping: 15 }}
            className="flex flex-col items-center text-center"
          >
            <span className="text-4xl uppercase text-white" style={poppins}>
              VS
            </span>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.0 }}
              className="mt-1.5 text-[13px] uppercase text-white"
              style={poppins}
            >
              {isRanked ? t('showdown.ranked') : t('showdown.friendly')}{' '}
              <span style={{ color: accentMatch }}>1v1</span>
            </motion.div>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0.45, 1, 0.45] }}
              transition={{ delay: 1.2, duration: 2, repeat: Infinity }}
              className="mt-1 text-[10px] uppercase tracking-[0.18em] text-white/55"
              style={poppins}
            >
              {t('showdown.getReadyForKickoff')}
            </motion.div>
          </motion.div>

          {/* Player on bottom, normal order (card top, text bottom). */}
          <PlayerSide
            info={showdownPlayerData}
            side="left"
            variant="vertical"
            showPing={pingIndicatorEnabled}
            pingLabel={pingLabel}
            renderCharacter={renderCharacter}
          />
        </div>
      </div>
    );
  }

  // ── Horizontal variant (default — used in production) ────────────────
  return (
    <div className={`relative flex flex-col items-center justify-center overflow-hidden bg-surface-page px-2 sm:px-4 ${wrapperClassName}`}>
      <div className="relative z-10 grid w-full max-w-5xl grid-cols-[1fr_auto_1fr] items-start gap-1.5 sm:gap-8 md:gap-12">
        <div className="flex justify-center">
          <PlayerSide
            info={showdownPlayerData}
            side="left"
            showPing={pingIndicatorEnabled}
            pingLabel={pingLabel}
            renderCharacter={renderCharacter}
          />
        </div>

        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.6, type: 'spring', stiffness: 200, damping: 15 }}
          className="flex flex-col items-center self-center text-center"
        >
          <span
            className="text-3xl uppercase text-white sm:text-7xl md:text-8xl"
            style={poppins}
          >
            VS
          </span>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.0 }}
            className="mt-2 text-[10px] uppercase text-white sm:mt-5 sm:text-xl md:text-2xl"
            style={poppins}
          >
            {isRanked ? t('showdown.ranked') : t('showdown.friendly')}{' '}
            <span style={{ color: accentMatch }}>1v1</span>
          </motion.div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.45, 1, 0.45] }}
            transition={{ delay: 1.2, duration: 2, repeat: Infinity }}
            className="mt-1 text-[9px] uppercase tracking-[0.12em] text-white/55 sm:mt-2 sm:text-xs sm:tracking-[0.16em]"
            style={poppins}
          >
            <span className="sm:hidden">{t('showdown.kickoff')}</span>
            <span className="hidden sm:inline">{t('showdown.getReadyForKickoff')}</span>
          </motion.div>
        </motion.div>

        <div className="flex justify-center">
          <PlayerSide
            info={showdownOpponentData}
            side="right"
            showPing={pingIndicatorEnabled}
            pingLabel={pingLabel}
            renderCharacter={renderCharacter}
          />
        </div>
      </div>
    </div>
  );
}
