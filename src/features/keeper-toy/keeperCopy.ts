import type { KeeperCopy } from "./KeeperToy";

const number = new Intl.NumberFormat("tr-TR");
/** Turkish first (owner, 1 January 2027); other languages once it has shown that it brings players. */
export const KEEPER_TR: KeeperCopy = {
  title: "Kurtardığın Kadar Çay", hint: "Eldivenleri kaydır, her şeyi kurtar. Kediye dokunma!",
  // Tea, not lira: nobody may think there is money to win.
  money: (amount) => `${number.format(amount / 10)} çay`, seconds: "saniye kaldı", times: (n) => `x${n}`,
  saved: { ball: "Kurtardı!", gold: "Altın top!", slipper: "Terliği kaptı!", simit: "Simit bizde!", watermelon: "Karpuzu tuttu!", teapot: "Çay dökülmedi!" },
  goal: { ball: "Gol!", gold: "Altın kaçtı!", slipper: "Terlik yedin!", simit: "Simit ağlarda!", watermelon: "Karpuz golü!", teapot: "Çaydanlık golü!" },
  scratch: "Kedi tırmaladı!", home: "Kedi eve gitti",
  bonus: { title: "Bonus soru", line: "Doğru bil, çayların ikiye katlansın.", skip: "Geç", right: (amount) => `Doğru! Artık ${amount} senin.`, wrong: "Olmadı. Çayların sende kaldı.", lost: "Cevap gelmedi. Çayların sende kaldı.", go: "Sonucu gör" },
  over: "Günün golü", earned: "Kazandığın çay", saves: "Kurtarış", row: "En uzun seri", goals: "Yediğin gol",
  ranks: ["Kalenin efendisi", "Mahallenin duvarı", "Altın eldiven", "İyi kaleci", "Yedek kaleci", "Kaleye geçen çocuk"],
  silly: { teapot: "Çaydanlıktan gol yedin.", watermelon: "Karpuzdan gol yedin.", slipper: "Terlikten gol yedin.", simit: "Simitten gol yedin." }, clean: "Hiç gol yemedin!",
  share: "Arkadaşına at", sum: "Maçın özeti",
  sheet: { hold: "Resme basılı tut ve kaydet", save: "Resmi kaydet", copyLink: "Linki kopyala", copied: "Kopyalandı", close: "Kapat" }, again: "Yeniden",
  shareText: (amount, rank) => `45 saniyede ${amount} kazandım: ${rank}. Çaylar benden! Sen kaç çay kazanırsın?`,
};
