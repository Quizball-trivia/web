/**
 * The room games this build can draw, declared in the socket handshake: the server never sends a lobby or a match of a
 * game a tab did not declare (an older tab cannot draw it). Kept equal to the room screen's registry (roomGames.ts) by
 * a test; it lives here so the socket client does not import the game screens.
 */
// The Season 3 switch (SEASON_3_ENABLED in @/lib/config), read here directly: the socket client must not depend on config.
const SEASON_3 = process.env.NEXT_PUBLIC_SEASON_3 === "1";

/** Season 3 adds the Countdown and Career Path duels and the online-only ranked tables of the duel games; off, the handshake is exactly the pre-Season 3 one. */
export const CLIENT_ROOM_GAMES: readonly string[] = [
  "aproximado", "shared_player", "name_chain", "tenable", "football_race", "codenames", "dato_falso", "conexiones", "darts501", "draft", "zone_match",
  ...(SEASON_3 ? ["countdown", "career_path", "minuto", "buscaminas", "pistas", "ultimo", "football_treble"] : []),
];
/**
 * Newer versions of a game this build draws (`<game>@<version>`): Codenames word boards (2) and turn timers (3), the
 * Season 3 only: the Quiz Match with paid helplines (2) and the ban-only category draft (6: two bans each, the rest
 * shuffled and dealt). Declared next to the games. A tab that doesn't declare the draft gets a Quiz Match dealt at
 * random: the server deals a match the draft only when every player's tab declares it. Season 3 also draws the items
 * match (7: owned helplines picked before the search, Fans / Freeze / Noise / Shuffle, both seats' celebration and
 * tifo). The turn-by-turn draft (4) and its items match (5) are not declared: this build has no screen for picking,
 * so a server that still deals them gives this tab a match dealt at random instead.
 */
export const CLIENT_GAME_VERSIONS: readonly string[] = ["codenames@2", "codenames@3", ...(SEASON_3 ? ["zone_match@2", "zone_match@6", "zone_match@7"] : [])];
