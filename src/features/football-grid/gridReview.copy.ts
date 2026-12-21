import type { Locale } from '@/lib/i18n/messages';

export interface GridReviewCopy {
  title: string;
  body: string;
  board: string;
  boardWon: string;
  boardLost: string;
  boardDrawn: string;
  /** A board stopped without a result (cancelled, nobody loaded, both dropped). */
  boardCancelled: string;
  /** Labels the series score on the result: boards won, not squares. */
  boardsWon: string;
  /** Why the last board ended, under a series title. */
  lastBoard: string;
  allAnswers: string;
  showAll: string;
  moreAnswers: string;
  loading: string;
  failed: string;
  retry: string;
}

export const GRID_REVIEW_COPY: Record<Locale, GridReviewCopy> = {
  en: { title: 'Board by board', body: 'Tap a square to see who fits it.', board: 'Board {n}', boardWon: 'You won this board', boardLost: 'Opponent won this board', boardDrawn: 'This board was drawn', boardCancelled: 'This board was called off', boardsWon: 'Boards won', lastBoard: 'Last board', allAnswers: 'Accepted answers: {n}', showAll: 'Show all answers', moreAnswers: 'and {n} more', loading: 'Loading…', failed: 'Could not load this. Try again.', retry: 'Try again' },
  ka: { title: 'დაფები სათითაოდ', body: 'შეეხე უჯრას და ნახე, ვინ ერგება.', board: 'დაფა {n}', boardWon: 'ეს დაფა შენ მოიგე', boardLost: 'ეს დაფა მეტოქემ მოიგო', boardDrawn: 'ეს დაფა ფრედ დასრულდა', boardCancelled: 'ეს დაფა შეწყდა', boardsWon: 'მოგებული დაფები', lastBoard: 'ბოლო დაფა', allAnswers: 'სწორი პასუხები: {n}', showAll: 'ყველა პასუხის ნახვა', moreAnswers: 'და კიდევ {n}', loading: 'იტვირთება…', failed: 'ვერ ჩაიტვირთა. სცადე ხელახლა.', retry: 'ხელახლა ცდა' },
  es: { title: 'Tablero a tablero', body: 'Toca una casilla para ver quién encaja.', board: 'Tablero {n}', boardWon: 'Ganaste este tablero', boardLost: 'El rival ganó este tablero', boardDrawn: 'Este tablero acabó en empate', boardCancelled: 'Este tablero se suspendió', boardsWon: 'Tableros ganados', lastBoard: 'Último tablero', allAnswers: 'Respuestas válidas: {n}', showAll: 'Ver todas las respuestas', moreAnswers: 'y {n} más', loading: 'Cargando…', failed: 'No se pudo cargar. Inténtalo de nuevo.', retry: 'Reintentar' },
  tr: { title: 'Tahta tahta', body: 'Kimlerin uyduğunu görmek için bir kareye dokun.', board: 'Tahta {n}', boardWon: 'Bu tahtayı sen kazandın', boardLost: 'Bu tahtayı rakip kazandı', boardDrawn: 'Bu tahta berabere bitti', boardCancelled: 'Bu tahta iptal edildi', boardsWon: 'Kazanılan tahtalar', lastBoard: 'Son tahta', allAnswers: 'Geçerli cevaplar: {n}', showAll: 'Tüm cevapları göster', moreAnswers: 've {n} tane daha', loading: 'Yükleniyor…', failed: 'Yüklenemedi. Tekrar dene.', retry: 'Tekrar dene' },
  ru: { title: 'Поле за полем', body: 'Нажми на клетку, чтобы увидеть, кто подходит.', board: 'Поле {n}', boardWon: 'Это поле за тобой', boardLost: 'Это поле за соперником', boardDrawn: 'Ничья на этом поле', boardCancelled: 'Эта доска была отменена', boardsWon: 'Выиграно полей', lastBoard: 'Последнее поле', allAnswers: 'Подходящих ответов: {n}', showAll: 'Показать все ответы', moreAnswers: 'и ещё {n}', loading: 'Загрузка…', failed: 'Не удалось загрузить. Попробуй ещё раз.', retry: 'Повторить' },
  pt: { title: 'Tabuleiro a tabuleiro', body: 'Toque em uma casa para ver quem se encaixa.', board: 'Tabuleiro {n}', boardWon: 'Você venceu este tabuleiro', boardLost: 'O adversário venceu este tabuleiro', boardDrawn: 'Este tabuleiro terminou empatado', boardCancelled: 'Este tabuleiro foi cancelado', boardsWon: 'Tabuleiros vencidos', lastBoard: 'Último tabuleiro', allAnswers: 'Respostas válidas: {n}', showAll: 'Ver todas as respostas', moreAnswers: 'e mais {n}', loading: 'Carregando…', failed: 'Não foi possível carregar. Tente de novo.', retry: 'Tentar de novo' },
  de: { title: 'Brett für Brett', body: 'Tippe auf ein Feld, um zu sehen, wer passt.', board: 'Brett {n}', boardWon: 'Dieses Brett ging an dich', boardLost: 'Dieses Brett ging an den Gegner', boardDrawn: 'Dieses Brett endete unentschieden', boardCancelled: 'Dieses Brett wurde abgebrochen', boardsWon: 'Gewonnene Bretter', lastBoard: 'Letztes Brett', allAnswers: 'Gültige Antworten: {n}', showAll: 'Alle Antworten zeigen', moreAnswers: 'und {n} weitere', loading: 'Lädt…', failed: 'Konnte nicht geladen werden. Versuch es noch einmal.', retry: 'Noch einmal' },
  fr: { title: 'Grille par grille', body: 'Touche une case pour voir qui convient.', board: 'Grille {n}', boardWon: 'Tu as gagné cette grille', boardLost: 'L’adversaire a gagné cette grille', boardDrawn: 'Match nul sur cette grille', boardCancelled: 'Cette grille a été annulée', boardsWon: 'Grilles gagnées', lastBoard: 'Dernière grille', allAnswers: 'Réponses acceptées : {n}', showAll: 'Voir toutes les réponses', moreAnswers: 'et {n} de plus', loading: 'Chargement…', failed: 'Chargement impossible. Réessaie.', retry: 'Réessayer' },
  el: { title: 'Ταμπλό προς ταμπλό', body: 'Πάτα ένα τετράγωνο για να δεις ποιοι ταιριάζουν.', board: 'Ταμπλό {n}', boardWon: 'Κέρδισες αυτό το ταμπλό', boardLost: 'Ο αντίπαλος κέρδισε αυτό το ταμπλό', boardDrawn: 'Αυτό το ταμπλό έληξε ισόπαλο', boardCancelled: 'Αυτός ο πίνακας ακυρώθηκε', boardsWon: 'Ταμπλό που κερδήθηκαν', lastBoard: 'Τελευταίο ταμπλό', allAnswers: 'Αποδεκτές απαντήσεις: {n}', showAll: 'Δες όλες τις απαντήσεις', moreAnswers: 'και {n} ακόμη', loading: 'Φόρτωση…', failed: 'Δεν φορτώθηκε. Δοκίμασε ξανά.', retry: 'Δοκίμασε ξανά' },
  ar: { title: "لوحة بعد لوحة", body: "اضغط على مربع لمعرفة اللاعب الذي تنطبق عليه الشروط.", board: "اللوحة {n}", boardWon: "فزت بهذه اللوحة", boardLost: "فاز خصمك بهذه اللوحة", boardDrawn: "انتهت هذه اللوحة بالتعادل", boardCancelled: "أُلغيت هذه اللوحة", boardsWon: "اللوحات التي فزت بها", lastBoard: "اللوحة الأخيرة", allAnswers: "الإجابات المقبولة: {n}", showAll: "اعرض كل الإجابات", moreAnswers: "و{n} إجابات أخرى", loading: "جارٍ التحميل…", failed: "تعذّر تحميل هذا. حاول مجددا.", retry: "حاول مجددًا" },
  it: { title: 'Griglia per griglia', body: 'Tocca una casella per vedere chi è valido.', board: 'Griglia {n}', boardWon: 'Hai vinto questa griglia', boardLost: 'L’avversario ha vinto questa griglia', boardDrawn: 'Questa griglia è finita in parità', boardCancelled: 'Questa griglia è stata annullata', boardsWon: 'Griglie vinte', lastBoard: 'Ultima griglia', allAnswers: 'Risposte valide: {n}', showAll: 'Mostra tutte le risposte', moreAnswers: 'e altri {n}', loading: 'Caricamento…', failed: 'Caricamento non riuscito. Riprova.', retry: 'Riprova' },
  id: { title: 'Papan demi papan', body: 'Ketuk kotak untuk melihat siapa yang cocok.', board: 'Papan {n}', boardWon: 'Kamu memenangkan papan ini', boardLost: 'Lawan memenangkan papan ini', boardDrawn: 'Papan ini berakhir seri', boardCancelled: 'Papan ini dibatalkan', boardsWon: 'Papan dimenangkan', lastBoard: 'Papan terakhir', allAnswers: 'Jawaban yang diterima: {n}', showAll: 'Tampilkan semua jawaban', moreAnswers: 'dan {n} lagi', loading: 'Memuat…', failed: 'Gagal memuat. Coba lagi.', retry: 'Coba lagi' },
};

export const fillReview = (template: string, n: number) => template.replace('{n}', String(n));
