import { useCallback, useState } from 'react';

interface Turn { matchId: string; turnNumber: number }

/** The square the player is answering, in the turn it was tapped in: a later turn, or the next board of a series, starts with none. */
export function useSelectedCell(turn: Turn | null): [number | null, (cell: number | null) => void] {
  const key = turn && `${turn.matchId}:${turn.turnNumber}`;
  const [selected, setSelected] = useState<{ key: string; cell: number } | null>(null);
  const select = useCallback((cell: number | null) => setSelected(cell === null || key === null ? null : { key, cell }), [key]);
  return [selected && selected.key === key ? selected.cell : null, select];
}
