'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, LoaderCircle } from 'lucide-react';
import { CardRig } from "@/features/card-animations/CardFigure";
import { PORTRAIT_POSE } from "@/features/card-animations/moves";
import { AvatarPreview } from '@/components/AvatarPreview';
import { CountryFlag } from '@/components/CountryFlag';
import { getTierFrameSrc } from '@/utils/tierVisuals';
import { getClub } from '@/lib/clubs';
import { cn } from '@/lib/utils';
import { SEASON_3_ENABLED } from '@/lib/config';
import { useLocale } from '@/contexts/LocaleContext';
import type { AvatarCustomization } from '@/types/game';
import type { AuctionPlayer } from '../types';

import { formatMoney, STARTING_BUDGET } from '../data';
import { poppins } from '../constants/auction.constants';

function FramedAvatar({
  avatarSeed,
  ballId,
  customization,
  width,
  mirror,
  className,
  countryCode,
  clubId,
}: {
  avatarSeed: string;
  ballId?: string | null;
  customization?: AvatarCustomization | null;
  width: number;
  mirror?: boolean;
  className?: string;
  countryCode?: string | null;
  clubId?: string | null;
}) {
  const frameW = width;
  const frameH = Math.round(frameW * 1.58);
  const frameSrc = getTierFrameSrc('Academy');
  const chipW = Math.round(frameW * 0.22);
  const club = getClub(clubId ?? null);

  return (
    <div className={cn('relative', className)} style={{ width: frameW, height: frameH }}>
      <Image
        src={frameSrc}
        alt=""
        width={frameW}
        height={frameH}
        className="absolute inset-0 z-0 h-full w-full object-contain pointer-events-none"
      />
      {SEASON_3_ENABLED ? (
        <div className={cn('absolute inset-x-0 bottom-[9%] top-[12%] z-10 flex items-end justify-center', mirror && '-scale-x-100')}>
          <CardRig frame={PORTRAIT_POSE} ballId={ballId ?? null} customization={customization ?? { base: avatarSeed || 'avatar-1' }} style={{ width: Math.round(frameW * 0.6) }} />
        </div>
      ) : (
        <div className="absolute inset-x-0 bottom-[8%] top-[22%] z-10 flex items-center justify-center overflow-hidden">
          <AvatarPreview
            customization={customization ?? { base: avatarSeed || 'avatar-1' }}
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
          <Image
            src={club.logo}
            alt={club.label}
            width={80}
            height={80}
            unoptimized
            className="h-full w-full object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.5)]"
          />
        </div>
      )}
    </div>
  );
}

function PlayerSide({
  player,
  isHuman,
  index,
  ready,
}: {
  player: AuctionPlayer;
  isHuman: boolean;
  index: number;
  ready: boolean;
}) {
  const { t } = useLocale();
  const mirror = index > 0;
  // Flag + club render only when the seat actually carries them. They used to be
  // faked from the seat index, which showed real opponents a nationality and
  // club they never chose.
  const countryCode = player.country ?? null;
  const clubId = player.favoriteClub ?? null;

  const enterFrom = { x: index === 0 ? -180 : index === 2 ? 180 : 0, y: index === 1 ? 80 : 0, opacity: 0 };

  return (
    <motion.div
      initial={enterFrom}
      animate={{ x: 0, y: 0, opacity: 1 }}
      transition={{ delay: 0.3 + index * 0.12, type: 'spring', stiffness: 120, damping: 18 }}
      className="flex flex-col items-center"
    >
      <motion.div
        initial={{ scale: 0.7 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.5 + index * 0.12, type: 'spring', stiffness: 200 }}
        className="relative flex w-[88px] sm:w-[180px] md:w-[220px] items-center justify-center"
      >
        {/* Connecting → ready badge (spinner then green check), like ranked kickoff */}
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 360, damping: 18 }}
          className={cn(
            'absolute -top-2 left-1/2 z-30 flex size-7 -translate-x-1/2 items-center justify-center rounded-full border-2 border-surface-page shadow-[0_8px_24px_rgba(0,0,0,0.36)] sm:size-9',
            ready
              ? 'bg-brand-green text-white shadow-[0_6px_18px_rgba(88,204,2,0.45)]'
              : 'bg-black/62 text-brand-cyan backdrop-blur-md',
          )}
        >
          {ready ? (
            <Check className="size-4 stroke-[4] sm:size-5" />
          ) : (
            <LoaderCircle className="size-4 animate-spin sm:size-5" />
          )}
        </motion.div>
        <FramedAvatar
          avatarSeed={player.avatarSeed}
          ballId={player.ballId}
          customization={player.avatarCustomization}
          width={88}
          mirror={mirror}
          className="sm:hidden"
          countryCode={countryCode}
          clubId={clubId}
        />
        <FramedAvatar
          avatarSeed={player.avatarSeed}
          ballId={player.ballId}
          customization={player.avatarCustomization}
          width={180}
          mirror={mirror}
          className="hidden sm:block md:hidden"
          countryCode={countryCode}
          clubId={clubId}
        />
        <FramedAvatar
          avatarSeed={player.avatarSeed}
          ballId={player.ballId}
          customization={player.avatarCustomization}
          width={220}
          mirror={mirror}
          className="hidden md:block"
          countryCode={countryCode}
          clubId={clubId}
        />
      </motion.div>

      {/* Budget pill — same style as RP pill in ranked showdown. Uses the
          seat's recorded starting budget so a future economy change can't
          make this pill lie about what the seat actually got. */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 + index * 0.12 }}
        className="mt-2 sm:mt-3 flex h-6 w-[80px] items-center justify-center rounded-[8px] bg-brand-yellow text-[10px] uppercase text-surface-page sm:h-10 sm:w-[160px] sm:rounded-[12px] sm:text-[17px] md:w-[180px]"
        style={poppins}
      >
        {formatMoney(player.startingBudget ?? STARTING_BUDGET)}
      </motion.div>

      {/* Username */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 + index * 0.12 }}
        className="mt-1.5 sm:mt-3 max-w-[84px] truncate text-center text-[11px] uppercase text-white sm:max-w-[200px] sm:text-2xl"
        style={poppins}
      >
        {player.username}
      </motion.div>

      {/* Label — only the human gets a "You" tag. AI opponents are intentionally
          indistinguishable from real players (no "Bot" disclosure). */}
      {isHuman && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.95 + index * 0.12 }}
          className="mt-0.5 text-[10px] uppercase sm:mt-1 sm:text-sm"
          style={{ ...poppins, color: '#FFE500' }}
        >
          {t('auctionGame.youLabel')}
        </motion.div>
      )}
    </motion.div>
  );
}

export function AuctionShowdownScreen({
  players,
  humanPlayerId,
  onComplete,
  readyMode = 'simulated',
}: {
  players: AuctionPlayer[];
  humanPlayerId: string;
  onComplete: () => void;
  /**
   * 'simulated' (mock flow) flips each seat ready on a staggered timer.
   * 'seated' (live match) staggers the same animation, but the seats are
   * genuinely connected — the server only assembles matches from live
   * clients — so the badges reflect real presence rather than theatre.
   */
  readyMode?: 'simulated' | 'seated';
}) {
  const { t } = useLocale();
  const [readyIds, setReadyIds] = useState<Set<string>>(new Set());
  // The showdown must hold at least 3s even when every player flips ready
  // instantly — matches the server's prematch schedule minimum.
  const [minHoldDone, setMinHoldDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMinHoldDone(true), 3_000);
    return () => clearTimeout(t);
  }, []);
  const allReady = minHoldDone && players.length > 0 && players.every((p) => readyIds.has(p.id));

  useEffect(() => {
    // Both modes stagger the flip for the reveal beat; in 'seated' mode every
    // player is already on the socket room, so this is pacing, not simulation.
    void readyMode;
    const timers = players.map((p, i) =>
      setTimeout(() => {
        setReadyIds((prev) => new Set(prev).add(p.id));
      }, 700 + i * 350),
    );
    return () => timers.forEach(clearTimeout);
  }, [players, readyMode]);

  useEffect(() => {
    if (!allReady) return;
    const t = setTimeout(() => onComplete(), 450);
    return () => clearTimeout(t);
  }, [allReady, onComplete]);

  // Always horizontal — 3 players in a row with VS dividers (like the draft
  // banning banner). Cards scale down on mobile so all three fit side by side.
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-surface-page px-2 sm:px-4">
      <div
        className={`relative z-10 grid w-full max-w-6xl items-start ${players.length > 3 ? 'gap-1 [zoom:0.78] sm:gap-2 sm:[zoom:0.68] md:gap-4 lg:[zoom:0.9] xl:[zoom:1]' : 'gap-1.5 sm:gap-4 md:gap-6'}`}
        // One column a player with a VS between each: three in the classic mode, four in Auction 2.0.
        // The cards have fixed sizes made for three, so four are drawn smaller until the screen is wide enough.
        style={{ gridTemplateColumns: players.map(() => 'minmax(0,1fr)').join(' auto ') }}
      >
        {players.map((player, i) => (
          <div key={player.id} className="contents">
            {i > 0 && (
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.6 + i * 0.1, type: 'spring', stiffness: 200, damping: 15 }}
                className="flex flex-col items-center self-center text-center"
              >
                <span
                  className="text-2xl uppercase text-white sm:text-5xl md:text-6xl"
                  style={poppins}
                >
                  {t('auctionGame.vs')}
                </span>
              </motion.div>
            )}
            <div className="flex justify-center">
              <PlayerSide
                player={player}
                isHuman={player.id === humanPlayerId}
                index={i}
                ready={readyIds.has(player.id)}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Bottom labels */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.0 }}
        className="relative z-10 mt-6 text-[10px] uppercase text-white sm:mt-8 sm:text-xl md:text-2xl"
        style={poppins}
      >
        <span className="text-brand-green">{t('auctionGame.auctionPlayerCount', { count: players.length })}</span>
      </motion.div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={allReady ? { opacity: 1 } : { opacity: [0.45, 1, 0.45] }}
        transition={allReady ? { duration: 0.3 } : { delay: 1.2, duration: 2, repeat: Infinity }}
        className={cn(
          'relative z-10 mt-1 text-[9px] uppercase tracking-[0.12em] sm:mt-2 sm:text-xs sm:tracking-[0.16em]',
          allReady ? 'font-black text-brand-green' : 'text-white/55',
        )}
        style={poppins}
      >
        {allReady ? t('friend.everyoneReady') : t('auctionGame.connectingPlayers')}
      </motion.div>
    </div>
  );
}
