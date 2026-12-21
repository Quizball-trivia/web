import { aproximadoRoomRules } from "@/features/aproximado/useRoom";
import { codenamesRoomRules } from "@/features/codenames/codenames.server";
import { conexionesRoomRules } from "@/features/conexiones/conexiones.server";
import { d501RoomRules } from "@/features/darts501/d501.view";
import { trebleRoomRules } from "@/features/football-board/TrebleRoom";
import { datoFalsoRoomRules } from "@/features/dato-falso/datoFalso.server";
import { draftRoomRules } from "@/features/draft/draft.room";
import { footballRaceRoomRules } from "@/features/football-race/race.server";
import { buscaminasRoomRules } from "@/features/buscaminas/BuscaminasRanked";
import { pistasRoomRules } from "@/features/pistas/PistasRanked";
import { ultimoRoomRules } from "@/features/ultimo/UltimoRanked";
import { minutoRoomRules } from "@/features/minuto/MinutoRanked";
import { nameChainRoomRules } from "@/features/name-chain/nameChain.view";
import { sharedPlayerRoomRules } from "@/features/shared-player/sharedPlayer.view";
import { tenableRoomRules } from "@/features/tenable/tenable.view";
import { zoneMatchRoomRules } from "@/features/zone-match/ZoneMatchRoom";
import { zoneMatchRoomRules as legacyZoneMatchRoomRules } from "@/features/zone-match-legacy/ZoneMatchRoom";
import { careerDuelRules } from "@/features/claim-duel/careerDuel.view";
import { countdownDuelRules } from "@/features/claim-duel/countdownDuel.view";
import { SEASON_3_ENABLED } from "@/lib/config";
import { CLIENT_GAME_VERSIONS } from "@/lib/realtime/clientGames";
import type { RoomClientRules } from "./useRoomConnection";

/** Command rules of every room game this build can draw. */
const RULES: Record<string, RoomClientRules<never>> = {
  aproximado: aproximadoRoomRules as RoomClientRules<never>,
  shared_player: sharedPlayerRoomRules as RoomClientRules<never>,
  name_chain: nameChainRoomRules as RoomClientRules<never>,
  tenable: tenableRoomRules as RoomClientRules<never>,
  football_race: footballRaceRoomRules as RoomClientRules<never>,
  codenames: codenamesRoomRules as RoomClientRules<never>,
  dato_falso: datoFalsoRoomRules as RoomClientRules<never>,
  conexiones: conexionesRoomRules as RoomClientRules<never>,
  darts501: d501RoomRules as RoomClientRules<never>,
  draft: draftRoomRules as RoomClientRules<never>,
  // Season 3 off: the Quiz Match exactly as before Season 3 (a frozen copy of main's).
  zone_match: (SEASON_3_ENABLED ? zoneMatchRoomRules : legacyZoneMatchRoomRules) as RoomClientRules<never>,
  // Season 3: the Countdown and Career Path duels, and the online-only ranked tables of the duel games.
  ...(SEASON_3_ENABLED
    ? {
        countdown: countdownDuelRules as RoomClientRules<never>,
        career_path: careerDuelRules as RoomClientRules<never>,
        minuto: minutoRoomRules as RoomClientRules<never>,
        buscaminas: buscaminasRoomRules as RoomClientRules<never>,
        pistas: pistasRoomRules as RoomClientRules<never>,
        ultimo: ultimoRoomRules as RoomClientRules<never>,
        football_treble: trebleRoomRules as RoomClientRules<never>,
      }
    : {}),
};

export const roomClientRulesFor = (game: string): RoomClientRules<unknown> | null => (RULES[game] as RoomClientRules<unknown> | undefined) ?? null;

/** The room games this build can draw: sent to the server, which seats nobody in a game their screen did not list. */
export const ROOM_CLIENT_GAMES: readonly string[] = [...Object.keys(RULES), ...CLIENT_GAME_VERSIONS];
