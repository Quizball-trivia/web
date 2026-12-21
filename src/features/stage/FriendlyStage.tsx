"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SEASON_3_ENABLED } from "@/lib/config";
import type { StageItemsPayload } from "@/lib/realtime/socket.types";
import type { AvatarCustomization } from "@/types/game";
import { seedOf } from "@/features/locker-games/shuffle";
import { MatchStage, type StageSeat } from "./MatchStage";
import { rivalItems, useMyLoadout } from "./myLoadout";
import { useStageCue } from "./stageCue";

interface Player {
  id: string;
  name: string;
  look: AvatarCustomization;
  items?: StageItemsPayload;
  points?: number;
}
interface Props {
  players: Player[];
  winner?: string | null;
  children: ReactNode;
}

/** The viewer is first. Keep the remaining positions stable even as standings change. */
export function FriendlyStage(props: Props) {
  if (!SEASON_3_ENABLED || props.players.length < 2 || props.players.length > 6) return <>{props.children}</>;
  return <Stadium {...props} />;
}

function Stadium({ players, winner, children }: Props) {
  const loadout = useMyLoadout(players[0].look);
  const cue = useStageCue();
  const [ready, setReady] = useState(false);
  const roster = JSON.stringify(players.map(({ id, name, look, items }) => ({ id, name, look, items })));
  const seats = useMemo<StageSeat[]>(() => (JSON.parse(roster) as Player[]).map((p, i) => ({
    name: p.name,
    look: i ? p.look : loadout.look,
    items: i ? rivalItems(p.items ?? null, seedOf(p.id)) : { celebration: loadout.celebration, ball: loadout.ball, tifo: loadout.tifo },
  })), [roster, loadout.look, loadout.celebration, loadout.ball, loadout.tifo]);
  const lastWinner = useRef<string | null | undefined>(undefined);
  const previous = useRef<Map<string, number> | null>(null);
  useEffect(() => {
    if (!ready || !loadout.ready) return;
    if (winner !== undefined) {
      if (lastWinner.current === winner) return;
      lastWinner.current = winner;
      const index = players.findIndex(p => p.id === winner);
      cue.onWin(index < 0 ? null : index);
    } else if (!previous.current) {
      cue.onIntro();
    } else {
      players.forEach((p, i) => {
        const before = previous.current?.get(p.id);
        if (before !== undefined && (p.points ?? 0) > before) cue.onCorrect(i);
      });
    }
    previous.current = new Map(players.map(p => [p.id, p.points ?? 0]));
  }, [ready, loadout.ready, players, cue, winner]);
  return <MatchStage seats={seats} cue={cue} theme={loadout.theme} onReady={setReady} clearBody column={1024} band={120}>{children}</MatchStage>;
}
