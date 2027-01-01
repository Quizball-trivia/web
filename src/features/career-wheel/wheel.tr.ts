import type { CareerWheelCopy } from "./CareerWheel";
import type { WheelSet } from "./wheelRules";

/** Turkish first (owner, 1 January 2027). Jokes and club names, nothing with a right or wrong answer. */
const c = (label: string, worth: number, shirt: string, a: string, b: string) => ({ label, worth, shirt, colors: [a, b] as const });
const o = (label: string, worth: number) => ({ label, worth });
export const WHEEL_TR: WheelSet = {
  steps: [
    { id: "academy", title: "Altyapı", options: [c("Galatasaray", 8, "jersey_galatasaray", "#a90432", "#fdb912"), o("Mahalle takımı", 2), c("Fenerbahçe", 8, "jersey_fenerbahce", "#0b2a6b", "#ffd800"), o("Halı saha", 1), c("Beşiktaş", 8, "jersey_besiktas", "#141414", "#e9ebee"), o("Okul takımı", 3), c("Trabzonspor", 8, "jersey_star_naples_crest_1", "#7a1f3d", "#4aa3d8"), o("Bursaspor", 6)] },
    { id: "role", title: "Mevkin", options: [o("Santrfor", 9), o("Sol bek", 5), o("10 numara", 10), o("Kaleci", 6), o("Kanat", 8), o("Stoper", 6), o("Ön libero", 6), o("Yedek kulübesi", 1)] },
    { id: "season", title: "İlk sezonun", options: [o("28 gol", 10), o("0 gol, 3 kırmızı", 1), o("12 asist", 8), o("Hep sakat", 1), o("9 gol", 6), o("90+5'te gol", 9), o("4 dakika oynadın", 2), o("Kaptan oldun", 8)] },
    { id: "move", title: "Büyük transfer", options: [c("Real Madrid", 10, "jersey_real", "#e9ebee", "#c9a227"), o("Kiralık gittin", 3), c("Liverpool", 9, "jersey_liverpool", "#c8102e", "#f6eb61"), o("Sağlık kontrolünden geçemedin", 1), c("Barcelona", 10, "jersey_barcelona", "#a50044", "#004d98"), o("Faks yetişmedi", 1), c("Bayern", 9, "jersey_bayern", "#dc052d", "#0066b2"), o("Evde kaldın", 3)] },
    { id: "fee", title: "Bonservisin", options: [o("80 milyon €", 10), o("Bedava", 3), o("12 milyon €", 6), o("Bir kasa mandalina", 1), o("45 milyon €", 8), o("25 milyon €", 7), o("İki forma, bir top", 1), o("120 milyon €", 10)] },
    { id: "nation", title: "Millî takım", options: [c("Kaptan, 100 maç", 10, "jersey_turkey", "#e30a17", "#ffffff"), o("Hiç çağrılmadın", 1), c("EURO yarı finali", 9, "jersey_turkey", "#e30a17", "#ffffff"), o("1 maç, 2 dakika", 3), c("Dünya Kupası golü", 10, "jersey_turkey", "#e30a17", "#ffffff"), o("Telefonun kapalıydı", 1), c("35 maç, 9 gol", 7, "jersey_turkey", "#e30a17", "#ffffff"), o("U21'de kaldın", 3)] },
    { id: "cups", title: "Kupaların", options: [o("Şampiyonlar Ligi", 10), o("Fair play ödülü", 3), o("5 lig şampiyonluğu", 9), o("Hazırlık kupası", 2), o("Türkiye Kupası", 7), o("Kupayı düşürdün", 1), o("Ballon d'Or", 10), o("2 lig, 3 kupa", 8)] },
    { id: "after", title: "Futboldan sonra", options: [o("Teknik direktör", 8), o("Kebapçı açtın", 5), o("Yorumcu oldun", 6), o("Hâlâ oynuyorsun", 7), o("Kulüp başkanı", 9), o("Heykelin dikildi", 10), o("Emlakçı oldun", 4), o("Halı sahaya döndün", 3)] },
  ],
  ranks: [{ from: 92, title: "Efsane" }, { from: 84, title: "Dünya yıldızı" }, { from: 75, title: "Taraftarın sevgilisi" }, { from: 65, title: "İyi topçu" }, { from: 55, title: "Joker oyuncu" }, { from: 0, title: "Halı saha kralı" }],
};
export const WHEEL_COPY_TR: CareerWheelCopy = {
  title: "Futbol Kariyer Çarkı", intro: "8 kez çevir, futbol hayatını yaşa.", spin: "Çevir", of: (n, all) => `${n} / ${all}`, overall: "Genel", share: "Arkadaşına at", sheet: { hold: "Resme basılı tut ve kaydet", save: "Resmi kaydet", copyLink: "Linki kopyala", copied: "Kopyalandı", close: "Kapat" }, again: "Yeniden",
  shareText: (rating, rank) => `Futbol kariyerim: ${rating}, ${rank}. Seninki kaç?`,
};
