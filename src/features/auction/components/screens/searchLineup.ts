'use client';

import { useEffect, useState } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import type { MessageKey } from '@/lib/i18n/messages';
import type { KarmaBand } from '@/lib/realtime/socket.types';
import type { AvatarCustomization } from '@/types/game';

/**
 * The auction search lineup: who is at the table so far, in the order the
 * seats fill, and the status line that goes with it. Drawn by Auction2Search.
 */

type SearchPlayer = {
  userId: string;
  displayName: string;
  avatarCustomization?: AvatarCustomization | null;
  /** The match-day ball they equipped, when the server sends it. */
  ballId?: string | null;
  country?: string | null;
  favoriteClub?: string | null;
  tier?: string | null;
  rp?: number | null;
  /** Placement games behind them, while their rank is hidden. */
  placement?: { played: number; needed: number } | null;
  budget?: number;
};

const EMPTY_SEARCH_PLAYERS: SearchPlayer[] = [];
/** When each seat first showed up, kept across the two mounts of the search screen (search, then lineup). */
const seenArrivals = new Map<string, number>();

/** What the search screen is given: the server's queue roster and who you are. */
export interface SearchScreenProps {
  joined: number;
  total?: number;
  players?: SearchPlayer[];
  botCount?: number;
  botPlayers?: Array<{ seatId: string; displayName: string; joinDelayMs?: number }>;
  selfUserId?: string | null;
  selfDisplayName?: string | null;
  selfAvatarSeed?: string | null;
  /** The real user's layered avatar — rendered on the "You" seat. */
  selfAvatarCustomization?: AvatarCustomization | null;
  onCancel?: () => void;
}

const SEARCH_STATUS_KEYS = [
  'auctionGame.searchStatusStep1',
  'auctionGame.searchStatusStep2',
  'auctionGame.searchStatusStep3',
] as const satisfies readonly MessageKey[];

const EMPTY_BOT_PLAYERS: NonNullable<SearchScreenProps['botPlayers']> = [];

export function statusKey(joined: number, total: number): MessageKey {
  if (joined >= total) return 'auctionGame.auctionStarting';
  const idx = Math.min(Math.max(joined - 1, 0), SEARCH_STATUS_KEYS.length - 1);
  return SEARCH_STATUS_KEYS[idx];
}

/** One seat of the search lineup, in the order the seats fill. */
export interface SearchSlot {
  userId: string;
  displayName: string;
  isSelf: boolean;
  avatarCustomization?: AvatarCustomization | null;
  ballId?: string | null;
  country?: string | null;
  favoriteClub?: string | null;
  tier?: string | null;
  rp?: number | null;
  /** Placement games behind them, while their rank is hidden. */
  placement?: { played: number; needed: number } | null;
  budget?: number;
  /** Karma by colour, once the ranked table is set. */
  karma?: KarmaBand;
}

/** Who is at the table so far, in the server's order: the match seats them the same way, so nobody changes places when it starts. */
export function useSearchSlots({
  total,
  players = EMPTY_SEARCH_PLAYERS,
  botPlayers = EMPTY_BOT_PLAYERS,
  selfUserId,
  selfDisplayName,
  selfAvatarCustomization,
}: Pick<SearchScreenProps, 'players' | 'botPlayers' | 'selfUserId' | 'selfDisplayName' | 'selfAvatarCustomization'> & { total: number }): { slots: SearchSlot[]; visibleJoined: number } {
  const { t } = useLocale();
  // Bots pop into the lineup at their server-chosen joinDelayMs (measured
  // from when the lineup payload arrived) instead of materializing as a
  // block — the fill reads like a real queue.
  const botKeys = botPlayers.map(bot => JSON.stringify([bot.seatId, bot.displayName, bot.joinDelayMs ?? 0]));
  const botRosterKey = JSON.stringify(botKeys);
  // Seeded from the arrivals already seen: the lineup that takes over from the search screen keeps every seat that had filled.
  const [botArrivals, setBotArrivals] = useState<Record<string, number>>(() => Object.fromEntries(seenArrivals));
  // Starts at the present, so seats restored from an earlier mount count the time that has already passed.
  const [staggerNow, setStaggerNow] = useState(() => Date.now());
  useEffect(() => {
    const keys: string[] = JSON.parse(botRosterKey);
    // The arrival clock is sampled once per roster, outside the state updater.
    const id = setTimeout(() => {
      const now = Date.now();
      // Preserve existing arrivals when only part of the external roster changes.
      if (seenArrivals.size > 64) seenArrivals.clear();
      for (const key of keys) if (!seenArrivals.has(key)) seenArrivals.set(key, now);
      setBotArrivals(Object.fromEntries(keys.map(key => [key, seenArrivals.get(key) ?? now])));
    }, 0);
    return () => clearTimeout(id);
  }, [botRosterKey]);
  const allBotsVisibleAt = botPlayers.reduce((latest, bot, index) => {
    const arrivedAt = botArrivals[botKeys[index]];
    return arrivedAt === undefined ? latest : Math.max(latest, arrivedAt + (bot.joinDelayMs ?? 0));
  }, 0);
  useEffect(() => {
    if (Date.now() >= allBotsVisibleAt) return;
    const timer = setInterval(() => setStaggerNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [allBotsVisibleAt]);
  const visibleBots = botPlayers.filter((bot, index) => {
    const arrivedAt = botArrivals[botKeys[index]];
    return arrivedAt !== undefined && Math.max(staggerNow, arrivedAt) - arrivedAt >= (bot.joinDelayMs ?? 0);
  });

  const selfPlayer = players.find((player) => player.userId === selfUserId);
  const self = {
    ...selfPlayer,
    userId: selfUserId ?? 'self',
    displayName: selfPlayer?.displayName || selfDisplayName || t('auctionGame.youLabel'),
    isSelf: true,
    avatarCustomization: selfPlayer?.avatarCustomization ?? selfAvatarCustomization,
  };
  const others = players.map((player) => (player === selfPlayer ? self : { ...player, isSelf: false }));
  const humanSlots: SearchSlot[] = (selfPlayer ? others : [self, ...others]).slice(0, total);
  const namedBotSlots = visibleBots
    .slice(0, Math.max(0, total - humanSlots.length))
    .map((player) => ({
      userId: player.seatId,
      displayName: player.displayName,
      isSelf: false,
      avatarCustomization: null,
    }));
  // `botCount` can briefly represent a staged capacity slot before the server
  // has selected a persistent/ephemeral bot profile. Never invent a generic
  // "AI player" identity for that interim state. A bot card becomes filled
  // only when `botPlayers` carries the actual selected smart-bot name.
  const slots = [...humanSlots, ...namedBotSlots];
  // Status copy and the loader animation follow the VISIBLE lineup, so the
  // "2/3" moment lands exactly when the second seat pops in.
  const visibleJoined = Math.min(total, slots.length);
  return { slots, visibleJoined };
}
