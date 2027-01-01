import { describe, expect, it } from "vitest";

import type { Club } from "@/lib/clubs";
import { clubCountryName, clubName, foldName, groupClubs, indexClubs, searchClubs, type ClubNames } from "../clubSearch";

const club = (id: string, value: string, countryCode: string): Club => ({ id, value, label: value, countryCode, country: countryCode, logo: "", primaryColor: "#000000" });

const CLUBS = [
  club("northwick", "Northwick Rovers", "GB-ENG"),
  club("arsenal", "Arsenal", "GB-ENG"),
  club("al-zorvik", "Al-Zorvik", "SA"),
  club("ilgaz", "Ilgazspor", "TR"),
  club("kestane", "Kestanespor", "TR"),
];
const NAMES: ClubNames = {
  arsenal: ["Arsenal", "არსენალი", "", "", "Арсенал", "", "", "", "Άρσεναλ", "", "", "أرسنال", ""],
  kestane: ["Kestanespor", "ქესთანესპორი", "", "", "", "", "", "", "", "", "", "", "KS"],
  ilgaz: ["Ilgazspor", "", "", "Ilgazspor", "", "", "", "", "", "", "", "", ""],
  "al-zorvik": ["Al-Zorvik", "", "", "", "Аль-Зорвик", "", "", "", "Αλ Ζόρβικ", "", "", "الزورفيك", ""],
  northwick: ["Northwick Rovers", "", "", "", "", "", "", "", "", "", "", "", ""],
};
const find = (query: string, locale: "en" | "ka" | "ar" | "tr" = "en") => searchClubs(indexClubs(CLUBS, NAMES, null, locale), query).map(({ id }) => id);

describe("the club picker", () => {
  it("puts the player's country first, then the big European clubs, then the other countries by name", () => {
    const groups = groupClubs(CLUBS, NAMES, "TR", "en");
    expect(groups.map(({ key }) => key)).toEqual(["TR", "big", "GB-ENG", "SA"]);
    expect(groups[0].clubs.map(({ id }) => id)).toEqual(["kestane", "ilgaz"]);
    expect(groups[1].clubs.map(({ id }) => id)).toEqual(["arsenal"]);
  });

  it("does not repeat a home club among the big ones, and starts with them when the country has no clubs here", () => {
    expect(groupClubs(CLUBS, NAMES, "GB", "en").map(({ key }) => key)).toEqual(["GB-ENG", "SA", "TR"]);
    expect(groupClubs(CLUBS, NAMES, null, "en")[0].key).toBe("big");
  });

  it("finds a club by its name in any alphabet, a short name, a part of it and its country", () => {
    expect(find("АРСЕН")).toEqual(["arsenal"]);
    expect(find("αρσεναλ")).toEqual(["arsenal"]);
    expect(find("ارسنال")).toEqual(["arsenal"]);
    expect(find("alzorvik")).toEqual(["al-zorvik"]);
    expect(find("زورفيك")).toEqual(["al-zorvik"]);
    expect(find("ks")[0]).toBe("kestane");
    expect(find("rovers")).toEqual(["northwick"]);
    expect(find("თურქეთი", "ka")).toEqual(["kestane", "ilgaz"]);
    expect(find("İLGAZ", "tr")).toEqual(["ilgaz"]);
    expect(find("nothing here")).toEqual([]);
  });

  it("puts a home club before a better known one of the same name", () => {
    const twins = [club("zorvik-far", "Zorvik", "SA"), club("zorvik-home", "Zorvik", "EG")];
    const search = (home: string | null) => searchClubs(indexClubs(twins, { "zorvik-far": ["Zorvik"], "zorvik-home": ["Zorvik"] }, home, "en"), "zorvik").map(({ id }) => id);
    expect(search(null)).toEqual(["zorvik-far", "zorvik-home"]);
    expect(search("EG")).toEqual(["zorvik-home", "zorvik-far"]);
  });

  it("writes club and country names in the player's language", () => {
    expect(clubName(CLUBS[1], NAMES, "ka")).toBe("არსენალი");
    expect(clubName(CLUBS[1], NAMES, "de")).toBe("Arsenal");
    expect(clubName(CLUBS[1], null, "ka")).toBe("Arsenal");
    expect(clubCountryName("GB-SCT", "ar")).toBe("اسكتلندا");
    expect(clubCountryName("JP", "ka")).toBe("იაპონია");
    expect(foldName("Bodø/Glimt")).toBe("bodo glimt");
  });
});
