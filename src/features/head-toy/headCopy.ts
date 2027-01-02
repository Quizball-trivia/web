import type { ItemKind } from "./headRules";
import type { HeadCopy } from "./HeadToy";

const ITEMS: Record<ItemKind, string> = { tea: "Çay içti, hızlandı!", simit: "Simit yedi, kafası büyüdü!", slipper: "Terlik geliyor!", melon: "Top karpuz oldu!" };
/** Turkish only, like the other small games. */
export const HEAD_TR: HeadCopy = {
  title: "Kafa Futbolu", alone: "Tek başına", aloneNote: "Kupa: 4 maç", together: "2 kişi", togetherNote: "Aynı ekranda", yours: "Takımın", first: "1. oyuncu", second: "2. oyuncu", rival: "İlk rakibin", before: "Önceki takım", after: "Sonraki takım",
  begin: "Başla", controls: { left: "Sola", right: "Sağa", jump: "Zıpla", kick: "Vur" },
  rounds: ["Son 16", "Çeyrek final", "Yarı final", "Final"], go: "Başla!", goal: "Gol!", golden: "Altın gol! Kaleler büyüyor", wind: "Rüzgâr çıktı!", time: "Süre", items: ITEMS, slipped: "Terliği yedi!",
  won: (score) => `${score} kazandın!`, nextRound: (round, rival) => `${round}de rakibin ${rival}`, goOn: "Devam",
  bonus: { title: "Son şans", line: "Doğru bil, bu maçı bir daha oyna.", skip: "Geç", right: () => "Doğru! Maç baştan başlıyor.", wrong: "Olmadı. Kupa buraya kadar.", lost: "Cevap gelmedi. Kupa buraya kadar.", go: "Devam" },
  final: "Maç sonucu", cup: "Kupa senin!", out: (round) => (round === "Final" ? "Finalde kaybettin" : round === "Son 16" ? "Son 16'da elendin" : `${round}de elendin`), winner: (club) => `${club} kazandı!`,
  cupLine: "4 maç, 4 galibiyet. Mahalle seni konuşuyor.", outLine: "Bir dahaki sefere kupa senin olsun!", closeLine: "Son ana kadar belli değildi.", goldenLine: "Altın golle bitti.", bigLine: "Bu fark kapanmaz. Ya da kapanır mı?",
  wins: "Galibiyet", scored: "Attığın gol", conceded: "Yediğin gol", headers: "Kafa", kicks: "Şut", fastest: "En hızlı gol", seconds: (n) => `${n} sn`,
  share: "Arkadaşına at", again: "Yeni kupa", rematch: "Rövanş", change: "Takım değiştir",
  sheet: { hold: "Resme basılı tut ve kaydet", save: "Resmi kaydet", copyLink: "Linki kopyala", copied: "Kopyalandı", close: "Kapat" },
  shareCup: (club, round) => `Kafa futbolunda ${club} ile ${round === null ? "kupayı kazandım!" : round === "Final" ? "finalde kaybettim." : round === "Son 16" ? "son 16'da elendim." : `${round.toLocaleLowerCase("tr")}de elendim.`} Sen nereye kadar gidersin?`, shareMatch: (line) => `Kafa futbolu: ${line}. Rövanş var mı?`,
};
