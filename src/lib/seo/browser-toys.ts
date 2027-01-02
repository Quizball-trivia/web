/**
 * Small games of their own (no account, no questions bank) whose pages exist in one language only, for what people there
 * type into Google. They are not in the game catalogue: no Play card, no other languages. Addresses and names only.
 */
export interface BrowserToy { modeId: string; locale: "tr"; path: string; name: string; line: string; picture: string }

export const KEEPER_TOY: BrowserToy = {
  modeId: "keeperToy", locale: "tr", path: "/tr/futbol-oyunlari/kaleci-oyunu", name: "Kaleci Oyunu",
  line: "45 saniyede topu, terliği, karpuzu kurtar.", picture: "/assets/keeper-toy/card.webp",
};
export const CAREER_WHEEL: BrowserToy = {
  modeId: "careerWheel", locale: "tr", path: "/tr/futbol-oyunlari/futbol-kariyer-carki", name: "Futbol Kariyer Çarkı",
  line: "8 kez çevir, futbol hayatını yaşa.", picture: "/assets/career-wheel/card.webp",
};
export const REFEREE_TOY: BrowserToy = {
  modeId: "refereeToy", locale: "tr", path: "/tr/futbol-oyunlari/hakem-oyunu", name: "Hakem Oyunu",
  line: "10 pozisyon, düdük sende. Ofsayt mı, penaltı mı?", picture: "/assets/referee-toy/card.webp",
};
/** "Kafa futbolu", not "Kafa Topu": that is the name of somebody else's app. */
export const HEAD_TOY: BrowserToy = {
  modeId: "headToy", locale: "tr", path: "/tr/futbol-oyunlari/2-kisilik-kafa-futbolu", name: "2 Kişilik Kafa Futbolu",
  line: "Aynı ekranda iki kişi, 18 takım. Ya da tek başına kupa.", picture: "/assets/head-toy/card.webp",
};
export const BROWSER_TOYS: readonly BrowserToy[] = [HEAD_TOY, KEEPER_TOY, REFEREE_TOY, CAREER_WHEEL];
