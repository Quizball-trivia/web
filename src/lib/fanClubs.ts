import registryLetters from '@/data/club-letters.json';
import fanClubsData from '@/data/fan-clubs.json';
import { addFanClubs, clubs, getClub, type Club } from '@/lib/clubs';
import { clubShield, lettersFromName, type ShieldPattern } from '@/lib/clubShield';

/**
 * Clubs a fan can pick that have no crest of their own here: [id, stored value, country code, colour, colour, pattern, letters].
 * An 87 KB list, so it is a file of its own: the picker and the fan tables import it, every other page asks for it with
 * useClub() only when a player has such a club. An id that starts with "wl-" is the one its club board already has.
 */
const fanClubs: Club[] = (fanClubsData as [string, string, string, string, string, ShieldPattern, string][]).map(
  ([id, value, countryCode, first, second, pattern, letters]) => ({
    id, label: value, value, country: countryCode, countryCode, primaryColor: first,
    shield: { first, second, pattern, letters },
    // Drawn when shown: over a thousand shields would slow the start of the page.
    get logo() { return clubShield({ first, second, pattern, letters }); },
  }),
);
addFanClubs(fanClubs);

/**
 * Clubs selectable by a given user in the picker. Public clubs are always
 * included; a hidden club is included only when it is restricted to exactly this
 * user (e.g. the owms-only "Zlatan F.C."). Pass null for an anonymous/other user.
 */
export function selectableClubs(userId: string | null | undefined): Club[] {
  const registry = clubs.filter((c) => {
    if (!c.hidden) return true;
    return Boolean(c.restrictedToUserId && c.restrictedToUserId === userId);
  });
  return [...registry, ...fanClubs];
}

/** Every club a fan can pick; boards of other clubs appear once they have scoring players. */
export const BOARD_CLUB_IDS: readonly string[] = selectableClubs(null).map((club) => club.id);

/** One to three letters for a club's shield, by id or name; different for every club of a country in our list. */
export function clubLetters(idOrName: string): string {
  const club = getClub(idOrName);
  return club?.shield?.letters ?? (registryLetters as Record<string, string>)[club?.id ?? ''] ?? lettersFromName(club?.value ?? idOrName);
}
