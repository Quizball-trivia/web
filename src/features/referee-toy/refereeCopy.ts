import type { RefereeCopy } from "./RefereeToy";

/** Turkish only, like the other small games. */
export const REFEREE_TR: RefereeCopy = {
  title: "Hakem Oyunu",
  ask: { offside: "Ofsayt var mı?", tackle: "Penaltı mı?", line: "Top çizgiyi geçti mi?", hand: "Elle oynama mı?", guest: "Oyunu durduralım mı?", party: "Kart var mı?" },
  calls: { offside: "Ofsayt", play: "Devam", penalty: "Penaltı", dive: "Kendini attı", goal: "Gol", noGoal: "Gol değil", stop: "Oyunu durdur", card: "Sarı kart", noCard: "Kart yok" },
  replay: "VAR'a git", failed: "Oyun yüklenemedi. İnternetini kontrol et.", retry: "Tekrar dene", replays: (n) => `${n} hakkın var`, go: "Sıradaki pozisyon", end: "Maç bitti",
  right: ["Doğru karar!", "Kartal gözlü hakem!", "Tam isabet!"], wrong: ["Gözlük tak hakem!", "Yanlış karar!", "Tribün ayakta!"], late: "Düdüğü mü yuttun?",
  why: (scene) => {
    switch (scene.kind) {
      case "offside": return scene.ahead > 0 ? "Pas anında kaleciden önceki son adamı geçmişti: ofsayt." : "Pas anında kaleciden önceki son adamı geçmemişti: devam.";
      case "tackle": return scene.meets === "leg" ? "Topa değil, bacağa geldi: penaltı." : scene.meets === "ball" ? "Topu temiz aldı, rakibe faul yok: devam." : "Hiç temas yok, hakemi kandırmak istedi: sarı kart.";
      case "line": return scene.over > 0 ? "Topun tamamı çizgiyi geçti: gol." : "Topun tamamı çizgiyi geçmedi: gol değil.";
      case "hand": return scene.hits === "arm" ? "Kolunu açıp vücudunu büyüttü, top eline geldi: penaltı." : scene.hits === "head" ? "Top ele değil, kafaya geldi: devam." : "Top ele değil, gövdeye geldi: devam.";
      case "guest": return scene.takes ? `${scene.who === "cat" ? "Kedi" : "Teyze"} topu aldı: oyun durur, hakem atışı.` : `${scene.who === "cat" ? "Kedi" : "Teyze"} oyuna karışmadı: devam.`;
      case "party": return scene.shirtOff ? "Golden sonra formasını çıkaran sarı kart görür." : "Forma üstünde, dans serbest: kart yok.";
    }
  },
  mark: (tenths) => `${Math.floor(tenths / 10)},${tenths % 10}`, marks: "Puan", left: "saniye kaldı",
  bonus: { title: "Bonus soru", line: "Doğru bil, bir hatan silinsin.", skip: "Geç", right: () => "Doğru! Bir hatan silindi.", wrong: "Olmadı. Puanın aynı kaldı.", lost: "Cevap gelmedi. Puanın aynı kaldı.", go: "Sonucu gör" },
  earned: "Gözlemci puanın", outOf: "10 üzerinden", good: "Doğru karar", bad: "Hata", video: "VAR",
  ranks: ["Dünya Kupası hakemi", "Kokartlı hakem", "Süper Lig hakemi", "Amatör küme hakemi", "Halı saha hakemi", "Düdüğü kediye kaptıran hakem"],
  fans: { red: "Kırmızılar sana bayıldı. Maviler bütün maç itiraz etti.", blue: "Maviler sana bayıldı. Kırmızılar bütün maç itiraz etti." }, even: "İki takım da sana eşit derecede kızgın.", clean: "Hiç hata yok. İki takım da elini sıktı!",
  share: "Arkadaşına at", sum: "Maçtan sonra", again: "Yeniden",
  sheet: { hold: "Resme basılı tut ve kaydet", save: "Resmi kaydet", copyLink: "Linki kopyala", copied: "Kopyalandı", close: "Kapat" },
  shareText: (mark, rank) => `Gözlemci bana 10 üzerinden ${mark} verdi: ${rank}. Sen daha iyi hakem misin?`,
};
