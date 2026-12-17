import { asWordLocale, type WordLocale } from "@/features/wordgames/copy";

/** The words of a match's round-by-round review, the same for every game. */
export interface ReviewCopy {
  title: string; answer: string; noAnswer: string; passed: string;
  clues: string; clubs: string; chain: string; impostors: string;
  nobodyNamed: string; couldSay: string;
  ranOut: string; gaveUp: string; left: string;
  /** The match stopped before its last round because the result could no longer change. */
  early: string;
}

const COPY: Record<WordLocale, ReviewCopy> = {
  en: { title: "Round by round", answer: "Answer", noAnswer: "No answer", passed: "Passed", clues: "Clues shown", clubs: "Clubs", chain: "Chain", impostors: "Impostors", nobodyNamed: "Nobody named", couldSay: "Could have said", ranOut: "ran out of time", gaveUp: "gave up", left: "left", early: "The match ended early: the score could no longer be caught." },
  es: { title: "Ronda por ronda", answer: "Respuesta", noAnswer: "Sin respuesta", passed: "Pasó", clues: "Pistas mostradas", clubs: "Clubes", chain: "Cadena", impostors: "Impostores", nobodyNamed: "Nadie nombró", couldSay: "Se podía decir", ranOut: "se quedó sin tiempo", gaveUp: "se rindió", left: "se fue", early: "La partida terminó antes: la diferencia ya no se podía remontar." },
  ka: { title: "რაუნდების მიხედვით", answer: "პასუხი", noAnswer: "პასუხი არ არის", passed: "გამოტოვა", clues: "ნაჩვენები მინიშნებები", clubs: "კლუბები", chain: "ჯაჭვი", impostors: "მატყუარები", nobodyNamed: "ვერავინ დაასახელა", couldSay: "შეიძლებოდა თქმულიყო", ranOut: "დრო ამოეწურა", gaveUp: "დანებდა", left: "გავიდა", early: "მატჩი ადრე დასრულდა: ანგარიშის გათანაბრება უკვე შეუძლებელი იყო." },
  tr: { title: "Tur tur", answer: "Cevap", noAnswer: "Cevap yok", passed: "Pas geçti", clues: "Gösterilen ipuçları", clubs: "Kulüpler", chain: "Zincir", impostors: "Sahtekârlar", nobodyNamed: "Kimsenin bulamadığı", couldSay: "Söylenebilirdi", ranOut: "süresi doldu", gaveUp: "pes etti", left: "ayrıldı", early: "Maç erken bitti: fark artık kapatılamazdı." },
  ru: { title: "По раундам", answer: "Ответ", noAnswer: "Нет ответа", passed: "Пропуск", clues: "Показанные подсказки", clubs: "Клубы", chain: "Цепочка", impostors: "Самозванцы", nobodyNamed: "Никто не назвал", couldSay: "Можно было назвать", ranOut: "время вышло", gaveUp: "сдача", left: "выход из матча", early: "Матч закончился досрочно: отыграться было уже нельзя." },
  pt: { title: "Rodada por rodada", answer: "Resposta", noAnswer: "Sem resposta", passed: "Passou", clues: "Dicas mostradas", clubs: "Clubes", chain: "Sequência", impostors: "Impostores", nobodyNamed: "Ninguém disse", couldSay: "Dava para dizer", ranOut: "ficou sem tempo", gaveUp: "desistiu", left: "saiu", early: "A partida terminou antes: não dava mais para alcançar o placar." },
  de: { title: "Runde für Runde", answer: "Antwort", noAnswer: "Keine Antwort", passed: "Gepasst", clues: "Gezeigte Hinweise", clubs: "Vereine", chain: "Kette", impostors: "Hochstapler", nobodyNamed: "Von niemandem genannt", couldSay: "Möglich gewesen wäre", ranOut: "Zeit abgelaufen", gaveUp: "aufgegeben", left: "verlassen", early: "Das Match endete vorzeitig: Der Rückstand war nicht mehr aufzuholen." },
  fr: { title: "Manche par manche", answer: "Réponse", noAnswer: "Pas de réponse", passed: "A passé", clues: "Indices montrés", clubs: "Clubs", chain: "Chaîne", impostors: "Intrus", nobodyNamed: "Personne n’a trouvé", couldSay: "On pouvait dire", ranOut: "temps écoulé", gaveUp: "abandon", left: "a quitté", early: "Le match s’est terminé plus tôt : le score ne pouvait plus être rattrapé." },
  el: { title: "Γύρο γύρο", answer: "Απάντηση", noAnswer: "Καμία απάντηση", passed: "Πάσο", clues: "Στοιχεία που φάνηκαν", clubs: "Σύλλογοι", chain: "Αλυσίδα", impostors: "Δεν ταίριαζαν", nobodyNamed: "Δεν τις βρήκε κανείς", couldSay: "Θα μπορούσε να ειπωθεί", ranOut: "τέλος χρόνου", gaveUp: "παραιτήθηκε", left: "αποχώρησε", early: "Ο αγώνας τελείωσε νωρίτερα: το σκορ δεν μπορούσε πια να ανατραπεί." },
  ar: { title: "جولة تلو الأخرى", answer: "الإجابة", noAnswer: "لا توجد إجابة", passed: "تجاوز", clues: "التلميحات المعروضة", clubs: "الأندية", chain: "السلسلة", impostors: "المنتحلون", nobodyNamed: "لم يذكرها أحد", couldSay: "كان بإمكانك أن تقول", ranOut: "انتهى وقته", gaveUp: "استسلم", left: "متبقٍ", early: "انتهت المباراة مبكرا: لم يعد من الممكن تدارك النتيجة." },
  it: { title: "Turno per turno", answer: "Risposta", noAnswer: "Nessuna risposta", passed: "Ha passato", clues: "Indizi mostrati", clubs: "Squadre", chain: "Catena", impostors: "Impostori", nobodyNamed: "Nessuno ha detto", couldSay: "Si poteva dire", ranOut: "tempo scaduto", gaveUp: "resa", left: "abbandono", early: "La partita è finita prima: il distacco non si poteva più recuperare." },
  id: { title: "Ronde demi ronde", answer: "Jawaban", noAnswer: "Tidak ada jawaban", passed: "Lewat", clues: "Petunjuk yang muncul", clubs: "Klub", chain: "Rantai", impostors: "Penyusup", nobodyNamed: "Tidak ada yang menyebut", couldSay: "Bisa saja menyebut", ranOut: "kehabisan waktu", gaveUp: "menyerah", left: "keluar", early: "Pertandingan berakhir lebih awal: skornya sudah tidak bisa dikejar." },
};
export const reviewCopy = (locale: string): ReviewCopy => COPY[asWordLocale(locale)];
