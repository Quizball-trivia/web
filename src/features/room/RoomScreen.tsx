"use client";

import { reloadGame } from "@/lib/reloadGame";
import { RotateCw } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { useRealtimePrincipal } from "@/lib/realtime/realtime-principal";
import { AproximadoFrame } from "@/features/aproximado/AproximadoRoom";
import { aproximadoCopy } from "@/features/aproximado/aproximado.copy";
import { AproximadoRoomMatch } from "@/features/aproximado/RoomMatchScreen";
import { useAproximadoRoom, type RoomCommand } from "@/features/aproximado/useRoom";
import { codenamesScreens } from "@/features/codenames/CodenamesRoomScreens";
import type { CodenamesServerCommand } from "@/features/codenames/codenames.server";
import { d501Screens } from "@/features/darts501/D501Room";
import type { D501Command } from "@/features/darts501/d501.view";
import { draftScreens } from "@/features/draft/DraftRoom";
import type { DraftRoomCommand } from "@/features/draft/draft.room";
import { datoFalsoScreens } from "@/features/dato-falso/DatoFalsoRoom";
import { conexionesScreens } from "@/features/conexiones/ConexionesRoom";
import type { CxCommand } from "@/features/conexiones/conexiones.server";
import type { DfCommand } from "@/features/dato-falso/datoFalso.view";
import { footballRaceScreens } from "@/features/football-race/FootballRaceRoom";
import { trebleScreens, type TrebleCommand } from "@/features/football-board/TrebleRoom";
import type { FootballRaceCommand } from "@/features/football-race/race.server";
import { nameChainScreens } from "@/features/name-chain/NameChainRoom";
import type { NameChainCommand } from "@/features/name-chain/nameChain.view";
import { tenableScreens } from "@/features/tenable/TenableRoom";
import type { TenableCommand } from "@/features/tenable/tenable.view";
import { sharedPlayerScreens } from "@/features/shared-player/SharedPlayerRoom";
import type { SharedPlayerCommand } from "@/features/shared-player/sharedPlayer.view";
import { buscaminasRankedScreens, type BuscaminasRankedCommand } from "@/features/buscaminas/BuscaminasRanked";
import { pistasRankedScreens, type PistasRankedCommand } from "@/features/pistas/PistasRanked";
import { ultimoRankedScreens, type UltimoRankedCommand } from "@/features/ultimo/UltimoRanked";
import { minutoRankedScreens, type MinutoRankedCommand } from "@/features/minuto/MinutoRanked";
import { careerDuelScreens } from "@/features/claim-duel/CareerDuelRoom";
import type { CareerDuelCommand } from "@/features/claim-duel/careerDuel.view";
import { countdownDuelScreens } from "@/features/claim-duel/CountdownDuelRoom";
import type { CountdownDuelCommand } from "@/features/claim-duel/countdownDuel.view";
import { RoomGameShell } from "@/features/wordgames/RoomGameShell";
import { zoneMatchScreens, type ZoneMatchCommand } from "@/features/zone-match/ZoneMatchRoom";
import { stadiumHandoff } from "@/features/zone-match/search/stadiumHandoff";
// Season 3 off: the Quiz Match exactly as before Season 3 (a frozen copy of main's).
import { zoneMatchScreens as legacyZoneMatchScreens, type ZoneMatchCommand as LegacyZoneMatchCommand } from "@/features/zone-match-legacy/ZoneMatchRoom";
import { SEASON_3_ENABLED } from "@/lib/config";
import { ROOM_CLIENT_GAMES, roomClientRulesFor } from "./roomGames";
import { useRoomConnection } from "./useRoomConnection";

const poppins = { fontFamily: "'Poppins', sans-serif" } as const;

/** Same remount rule as the duel screen: a principal or match change never inherits the previous screen's state. */
export function RoomScreen({ matchId }: { matchId: string }) {
  const principal = useRealtimePrincipal();
  return <Room key={`${principal.kind}:${principal.userId ?? "none"}:${matchId}`} matchId={matchId} />;
}

type Connection<C> = ReturnType<typeof useRoomConnection<C>>;

/** One connection per match screen; the first state says which game's screen draws it. */
function Room({ matchId }: { matchId: string }) {
  const room = useRoomConnection<unknown>(matchId, ROOM_CLIENT_GAMES, roomClientRulesFor);
  // A Quiz Match the search screen just found (Season 3) is drawn as one from the first paint: its stadium carries on.
  const game = room.snapshot?.game ?? (SEASON_3_ENABLED && stadiumHandoff(matchId) ? "zone_match" : "aproximado");
  if (game === "aproximado") return <Aproximado room={room as Connection<RoomCommand>} />;
  if (game === "shared_player") return <RoomGameShell room={room as Connection<SharedPlayerCommand>} screens={sharedPlayerScreens} />;
  if (game === "name_chain") return <RoomGameShell room={room as Connection<NameChainCommand>} screens={nameChainScreens} />;
  if (game === "tenable") return <RoomGameShell room={room as Connection<TenableCommand>} screens={tenableScreens} />;
  if (game === "football_race") return <RoomGameShell room={room as Connection<FootballRaceCommand>} screens={footballRaceScreens} />;
  if (game === "codenames") return <RoomGameShell room={room as Connection<CodenamesServerCommand>} screens={codenamesScreens} />;
  if (game === "dato_falso") return <RoomGameShell room={room as Connection<DfCommand>} screens={datoFalsoScreens} />;
  if (game === "conexiones") return <RoomGameShell room={room as Connection<CxCommand>} screens={conexionesScreens} />;
  if (game === "darts501") return <RoomGameShell room={room as Connection<D501Command>} screens={d501Screens} />;
  if (game === "draft") return <RoomGameShell room={room as Connection<DraftRoomCommand>} screens={draftScreens} />;
  if (game === "countdown") return <RoomGameShell room={room as Connection<CountdownDuelCommand>} screens={countdownDuelScreens} />;
  if (game === "career_path") return <RoomGameShell room={room as Connection<CareerDuelCommand>} screens={careerDuelScreens} />;
  if (SEASON_3_ENABLED && game === "football_treble") return <RoomGameShell room={room as Connection<TrebleCommand>} screens={trebleScreens} />;
  // (An online-only game: not one of the lobby's room games, so not in their type.)
  if ((game as string) === "minuto") return <RoomGameShell room={room as Connection<MinutoRankedCommand>} screens={minutoRankedScreens} />;
  if ((game as string) === "buscaminas") return <RoomGameShell room={room as Connection<BuscaminasRankedCommand>} screens={buscaminasRankedScreens} />;
  if ((game as string) === "pistas") return <RoomGameShell room={room as Connection<PistasRankedCommand>} screens={pistasRankedScreens} />;
  if ((game as string) === "ultimo") return <RoomGameShell room={room as Connection<UltimoRankedCommand>} screens={ultimoRankedScreens} />;
  if (game === "zone_match") {
    return SEASON_3_ENABLED
      ? <RoomGameShell room={room as Connection<ZoneMatchCommand>} screens={zoneMatchScreens} matchId={matchId} />
      : <RoomGameShell room={room as Connection<LegacyZoneMatchCommand>} screens={legacyZoneMatchScreens} music={false} />;
  }
  return <Outdated />;
}

function Aproximado({ room }: { room: Connection<RoomCommand> }) {
  return <AproximadoRoomMatch room={useAproximadoRoom(room)} />;
}

/** A game newer than this tab: the page was loaded before it shipped. */
function Outdated() {
  const { locale } = useLocale();
  const copy = aproximadoCopy(locale);
  return (
    <AproximadoFrame wide={false}>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <p role="alert" className="text-white/80">{copy.errors.default}</p>
        <button type="button" onClick={() => reloadGame()} className="flex h-11 items-center gap-2 rounded-full bg-white/10 px-6 text-sm font-bold uppercase" style={poppins}>
          <RotateCw className="size-4" aria-hidden />{copy.retry}
        </button>
      </div>
    </AproximadoFrame>
  );
}
