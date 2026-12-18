import { asWordLocale } from "@/features/wordgames/copy";

/** Copy of the name chain's relaxed practice (untimed, unranked). The rest of the screen uses the word games' copy. */
const practice = {
  en: {
    open: "Relaxed practice", hint: "No timer, not ranked: learn the names at your own pace.", badge: "Practice",
    banner: "No clock. Take your time: practice never counts for the leaderboard.",
    inChain: (n: number) => `${n} in this chain`, best: (n: number) => `Longest chain: ${n}`,
    endChain: "End chain", chainOver: "Chain over", newChain: "New chain", back: "Back to the daily", fromEnd: "Relaxed practice (no timer)",
    nobodyLeft: "No start names left. Great practice!",
  },
  es: {
    open: "Práctica tranquila", hint: "Sin reloj y sin ranking: aprendé los nombres a tu ritmo.", badge: "Práctica",
    banner: "Sin reloj. Tomate tu tiempo: la práctica no cuenta para el ranking.",
    inChain: (n: number) => `En esta cadena: ${n}`, best: (n: number) => `Cadena más larga: ${n}`,
    endChain: "Terminar cadena", chainOver: "Se acabó la cadena", newChain: "Nueva cadena", back: "Volver al desafío del día", fromEnd: "Práctica tranquila (sin reloj)",
    nobodyLeft: "No quedan nombres para empezar. ¡Buena práctica!",
  },
  ka: {
    open: "მშვიდი ვარჯიში", hint: "ტაიმერისა და რეიტინგის გარეშე: ისწავლე სახელები შენი ტემპით.", badge: "ვარჯიში",
    banner: "საათი არ არის. იფიქრე რამდენიც გინდა: ვარჯიში რეიტინგში არ ითვლება.",
    inChain: (n: number) => `ამ ჯაჭვში: ${n}`, best: (n: number) => `ყველაზე გრძელი ჯაჭვი: ${n}`,
    endChain: "ჯაჭვის დასრულება", chainOver: "ჯაჭვი დასრულდა", newChain: "ახალი ჯაჭვი", back: "დღის თამაშზე დაბრუნება", fromEnd: "მშვიდი ვარჯიში (ტაიმერის გარეშე)",
    nobodyLeft: "საწყისი სახელები ამოიწურა. კარგი ვარჯიში იყო!",
  },
  tr: {
    open: "Rahat antrenman", hint: "Süre yok, sıralamaya sayılmaz: isimleri kendi hızında öğren.", badge: "Antrenman",
    banner: "Süre yok. Acele etme; antrenman sıralamaya sayılmaz.",
    inChain: (n: number) => `Bu zincirde ${n} futbolcu`, best: (n: number) => `En uzun zincir: ${n}`,
    endChain: "Zinciri bitir", chainOver: "Zincir bitti", newChain: "Yeni zincir", back: "Günün oyununa dön", fromEnd: "Rahat antrenman (süresiz)",
    nobodyLeft: "Başlatacak isim kalmadı. Harika bir antrenmandı!",
  },
  ru: {
    open: "Спокойная тренировка", hint: "Без таймера и без рейтинга: учи имена в своём темпе.", badge: "Тренировка",
    banner: "Таймера нет. Не торопись: тренировка не идёт в рейтинг.",
    inChain: (n: number) => `В этой цепочке: ${n}`, best: (n: number) => `Самая длинная цепочка: ${n}`,
    endChain: "Закончить цепочку", chainOver: "Цепочка закончилась", newChain: "Новая цепочка", back: "Вернуться к игре дня", fromEnd: "Спокойная тренировка (без таймера)",
    nobodyLeft: "Стартовые имена закончились. Отличная тренировка!",
  },
  pt: {
    open: "Treino tranquilo", hint: "Sem cronômetro e fora do ranking: aprenda os nomes no seu ritmo.", badge: "Treino",
    banner: "Sem relógio. Vá com calma: o treino não conta para o ranking.",
    inChain: (n: number) => `Nesta sequência: ${n}`, best: (n: number) => `Maior sequência: ${n}`,
    endChain: "Encerrar sequência", chainOver: "Fim da sequência", newChain: "Nova sequência", back: "Voltar ao desafio do dia", fromEnd: "Treino tranquilo (sem cronômetro)",
    nobodyLeft: "Acabaram os nomes iniciais. Ótimo treino!",
  },
  de: {
    open: "Entspanntes Training", hint: "Ohne Timer und ohne Rangliste: Lerne die Namen in deinem Tempo.", badge: "Training",
    banner: "Keine Uhr. Lass dir Zeit: Training zählt nicht für die Rangliste.",
    inChain: (n: number) => `In dieser Kette: ${n}`, best: (n: number) => `Längste Kette: ${n}`,
    endChain: "Kette beenden", chainOver: "Kette vorbei", newChain: "Neue Kette", back: "Zurück zum Tagesspiel", fromEnd: "Entspanntes Training (ohne Timer)",
    nobodyLeft: "Keine Startnamen mehr übrig. Starkes Training!",
  },
  id: {
    open: "Latihan santai", hint: "Tanpa batas waktu dan tanpa peringkat: pelajari nama-namanya dengan santai.", badge: "Latihan",
    banner: "Tanpa timer. Santai saja: latihan tidak pernah dihitung dalam papan peringkat.",
    inChain: (n: number) => `${n} dalam rantai ini`, best: (n: number) => `Rantai terpanjang: ${n}`,
    endChain: "Akhiri rantai", chainOver: "Rantai berakhir", newChain: "Rantai baru", back: "Kembali ke harian", fromEnd: "Latihan santai (tanpa timer)",
    nobodyLeft: "Tak ada nama awal tersisa. Latihan yang bagus!",
  },
  ar: {
    open: "تدريب هادئ", hint: "بلا مؤقت أو ترتيب: تعلّم الأسماء على راحتك.", badge: "تدريب",
    banner: "لا مؤقت. خذ وقتك: التدريب لا يُحتسب أبدًا في لوحة الصدارة.",
    inChain: (n: number) => `${n} في هذه السلسلة`, best: (n: number) => `أطول سلسلة: ${n}`,
    endChain: "إنهاء السلسلة", chainOver: "انتهت السلسلة", newChain: "سلسلة جديدة", back: "العودة إلى التحدي اليومي", fromEnd: "تدريب هادئ (بلا مؤقت)",
    nobodyLeft: "لم تبقَ أسماء للبدء بها. تدريب رائع!",
  },
  it: {
    open: "Allenamento senza pressioni", hint: "Nessun timer, nessuna classifica: impara i nomi con i tuoi tempi.", badge: "Allenamento",
    banner: "Nessun timer. Fai con calma: l'allenamento non vale mai per la classifica.",
    inChain: (n: number) => `${n} in questa catena`, best: (n: number) => `Catena più lunga: ${n}`,
    endChain: "Termina la catena", chainOver: "Catena terminata", newChain: "Nuova catena", back: "Torna alla sfida giornaliera", fromEnd: "Allenamento senza pressioni (senza timer)",
    nobodyLeft: "Non ci sono più nomi da cui iniziare. Ottimo allenamento!",
  },
  fr: {
    open: "Entraînement libre", hint: "Sans chrono ni classement : apprends les noms à ton rythme.", badge: "Entraînement",
    banner: "Pas de chrono. Prends ton temps : l’entraînement ne compte jamais pour le classement.",
    inChain: (n: number) => `Dans cette suite : ${n}`, best: (n: number) => `Plus longue suite : ${n}`,
    endChain: "Terminer la suite", chainOver: "Suite terminée", newChain: "Nouvelle suite", back: "Retour au défi du jour", fromEnd: "Entraînement libre (sans chrono)",
    nobodyLeft: "Il ne reste aucun nom de départ. Bel entraînement !",
  },
  el: {
    open: "Χαλαρή εξάσκηση", hint: "Χωρίς χρονόμετρο και εκτός κατάταξης: μάθε τα ονόματα με τον ρυθμό σου.", badge: "Εξάσκηση",
    banner: "Χωρίς χρονόμετρο. Με την ησυχία σου: η εξάσκηση δεν μετρά ποτέ στην κατάταξη.",
    inChain: (n: number) => `Σε αυτή την αλυσίδα: ${n}`, best: (n: number) => `Μεγαλύτερη αλυσίδα: ${n}`,
    endChain: "Τερμάτισε την αλυσίδα", chainOver: "Η αλυσίδα τελείωσε", newChain: "Νέα αλυσίδα", back: "Πίσω στην καθημερινή πρόκληση", fromEnd: "Χαλαρή εξάσκηση (χωρίς χρονόμετρο)",
    nobodyLeft: "Δεν έμειναν ονόματα για να ξεκινήσεις. Καλή εξάσκηση!",
  },
} as const;

export const nameChainPracticeCopy = (locale: string) => practice[asWordLocale(locale)];
