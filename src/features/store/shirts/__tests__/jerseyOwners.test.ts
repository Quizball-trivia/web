import { expect, it } from "vitest";

import { JERSEY_DESIGN_PARTS } from "@/lib/avatars/parts";
import { getClub } from "@/lib/clubs";
import { fanClubId, fanOrder, whoseIs, type Fan } from "@/lib/fanOrder";
import { jerseyKind } from "../../jerseyKind";
import { ownerOfJersey } from "../shirts";

const first = (fan: Fan, n: number) => fanOrder(JERSEY_DESIGN_PARTS.map(({ id }) => id), fan, (id) => whoseIs(fan, ownerOfJersey(id) ?? {})).slice(0, n);
const ofTeam = (ids: string[], ...teams: string[]) => ids.every((id) => teams.some((team) => id.startsWith(`jersey_${team}`)));

it("every club's and country's shirt has an owner, and every such club a country", () => {
  const plain = ["home", "away", "third", "retro", "special", "champions", "gold"].map((id) => `jersey_${id}`);
  for (const { id } of JERSEY_DESIGN_PARTS) {
    if (plain.includes(id) || jerseyKind(id) === "other") { expect(ownerOfJersey(id), id).toBeUndefined(); continue; }
    const owner = ownerOfJersey(id);
    expect(owner, id).toBeDefined();
    expect(Boolean(owner!.country), id).toBe(jerseyKind(id) === "countries");
    if (owner!.club) expect(getClub(owner!.club)?.countryCode, id).toBeTruthy();
  }
});

it("Turkey's shirts are in front in Turkey, Brazil's in Brazil", () => {
  expect(ofTeam(first({ club: "besiktas", country: "TR" }, 2), "besiktas")).toBe(true);
  expect(ofTeam(first({ club: "besiktas", country: "TR" }, 8), "besiktas", "turkey", "galatasaray", "fenerbahce")).toBe(true);
  expect(ofTeam(first({ club: null, country: "BR" }, 6), "brazil", "flamengo", "corinthians")).toBe(true);
  const abroad = first({ club: "fc-barcelona", country: "TR" }, 2);
  expect(ofTeam([abroad[0]!], "turkey") && ofTeam([abroad[1]!], "barcelona")).toBe(true);
});

it("a club's name on an account is the club whose shirts we have, also the Turkish ones that are in the registry twice", () => {
  expect(["Beşiktaş", "Galatasaray", "Fenerbahçe", "Trabzonspor", "Real Madrid CF", "Real Madrid", "FC Barcelona"].map(fanClubId)).toEqual(["besiktas", "galatasaray", "fenerbahce", "trabzonspor", "real-madrid-cf", "real-madrid-cf", "fc-barcelona"]);
  expect(fanClubId(null)).toBeNull();
});

it("other names of a club are its public one too", () => {
  expect(["Internazionale", "Benfica", "Marseille"].map(fanClubId)).toEqual(["inter-milan", "sl-benfica", "olympique-de-marseille"]);
});
