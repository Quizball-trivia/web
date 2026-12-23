import { useEffect, useState } from 'react';
import { useLocale } from '@/contexts/LocaleContext';
import { getSocket } from '@/lib/realtime/socket-client';
import type { RankPreviewPayload } from '@/lib/realtime/socket.types';

export function useDuelStakes(source: RankPreviewPayload['source'], matchId: string | null) {
  const [preview, setPreview] = useState<RankPreviewPayload | null>(null);
  useEffect(() => {
    if (!matchId) return;
    const socket = getSocket();
    const ask = () => {
      if (socket.connected) socket.emit('rank:preview_get', { source, matchId });
    };
    const receive = (data: RankPreviewPayload) => {
      if (data.matchId === matchId && data.source === source) setPreview(data);
    };
    socket.on('rank:preview', receive);
    socket.on('connect', ask);
    ask();
    return () => {
      socket.off('rank:preview', receive);
      socket.off('connect', ask);
    };
  }, [source, matchId]);

  if (!preview || preview.matchId !== matchId || preview.source !== source) return { game: null, stakes: null };
  const { game, deltas } = preview;
  if (!deltas) return { game, stakes: null };
  return { game, stakes: <DuelStakes deltas={deltas} /> };
}

/** What this match is worth in Elo. */
export function DuelStakes({ deltas }: { deltas: NonNullable<RankPreviewPayload['deltas']> }) {
  const { t } = useLocale();
  const line = (label: string, value: number) => (
    <span>
      <span dir="auto">{label}</span>
      <strong dir="ltr" style={{ color: value > 0 ? '#91f89b' : value < 0 ? '#ff888c' : 'white' }}>
        {value > 0 ? '+' : value < 0 ? '−' : ''}{Math.abs(value)}
      </strong>
    </span>
  );
  return (
    <div data-showdown-stakes>
      {line(t('profileScreen.win'), deltas.win)}
      {deltas.draw !== undefined && line(t('profileScreen.draw'), deltas.draw)}
      {line(t('profileScreen.lose'), deltas.loss)}
    </div>
  );
}
