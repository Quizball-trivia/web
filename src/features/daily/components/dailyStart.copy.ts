import type { DailyChallengeSession } from "@/lib/domain/dailyChallenge";
import type { Locale } from "@/lib/i18n/locale";

/** The solo dailies that had no rules of their own before the first round (Closest Wins has its own start card; FIFA Cards is retired). */
export type StartCardType = Exclude<DailyChallengeSession["challengeType"], "statSniper" | "fifaCards">;

interface StartCopy {
  timed: (rounds: number, seconds: number) => string;
  perClue: (rounds: number, seconds: number) => string;
  untimed: (rounds: number) => string;
  /** `{start}`: the coins or points a run or a card starts with. */
  rules: Record<StartCardType, string>;
}

const COPY: Record<Locale, StartCopy> = {
  en: {
    timed: (n, s) => `${n} ${n === 1 ? "round" : "rounds"} · ${s}s each`,
    perClue: (n, s) => `${n} ${n === 1 ? "round" : "rounds"} · ${s}s per clue`,
    untimed: (n) => `${n} ${n === 1 ? "round" : "rounds"} · no clock`,
    rules: {
      moneyDrop: "You start with {start} coins. Place all of them on the answers: only what is on the right one stays. If nothing is placed when time runs out, the run ends.",
      trueFalse: "Decide whether each fact is true or false. Each right answer is a point; running out of time is a miss.",
      clues: "Name the answer from as few clues as you can. A wrong guess opens the next clue, and early answers score more.",
      countdown: "Type every answer you know. Small spelling slips are fine. Each answer found is a point.",
      putInOrder: "Put the items in the right order and submit. You get one try per round.",
      imposter: "Pick every correct answer and nothing else. Only the exact set scores.",
      careerPath: "Read the clubs and name the player. You get one guess per round.",
      highLow: "Pick the higher number in each pair. One wrong pick ends the round; clear every pair to score.",
      footballLogic: "Work out the answer from the pictures. You get one guess per round.",
      cardDetective: "Each card starts with {start} points. Clues and wrong names cost points; what is left when you name the player is your score.",
      missingXi: "Tap a shirt and name who started there. Each right name is a point; three wrong names end the squad.",
      passChain: "Link the two players through team-mates, one name at a time. Each solved chain is a point.",
    },
  },
  es: {
    timed: (n, s) => `${n} ${n === 1 ? "ronda" : "rondas"} · ${s} s cada una`,
    perClue: (n, s) => `${n} ${n === 1 ? "ronda" : "rondas"} · ${s} s por pista`,
    untimed: (n) => `${n} ${n === 1 ? "ronda" : "rondas"} · sin reloj`,
    rules: {
      moneyDrop: "Empiezas con {start} monedas. Repártelas todas entre las respuestas: solo se queda lo que pongas en la correcta. Si no hay nada puesto al acabar el tiempo, la partida termina.",
      trueFalse: "Decide si cada dato es verdadero o falso. Cada acierto es un punto; quedarse sin tiempo cuenta como fallo.",
      clues: "Adivina la respuesta con las menos pistas posibles. Un fallo abre la siguiente pista, y acertar antes da más puntos.",
      countdown: "Escribe todas las respuestas que sepas. Se aceptan pequeñas faltas. Cada respuesta encontrada es un punto.",
      putInOrder: "Pon los elementos en el orden correcto y envía. Tienes un intento por ronda.",
      imposter: "Elige todas las respuestas correctas y ninguna más. Solo puntúa el conjunto exacto.",
      careerPath: "Lee los clubes y di quién es el jugador. Tienes un intento por ronda.",
      highLow: "Elige el número más alto de cada pareja. Un fallo termina la ronda; supera todas las parejas para puntuar.",
      footballLogic: "Deduce la respuesta a partir de las imágenes. Tienes un intento por ronda.",
      cardDetective: "Cada carta empieza con {start} puntos. Las pistas y los nombres equivocados cuestan puntos; lo que quede al acertar es tu puntuación.",
      missingXi: "Toca una camiseta y di quién fue titular ahí. Cada acierto es un punto; tres fallos terminan el once.",
      passChain: "Une a los dos jugadores a través de compañeros, un nombre cada vez. Cada cadena resuelta es un punto.",
    },
  },
  ka: {
    timed: (n, s) => `${n} რაუნდი · თითო ${s} წამი`,
    perClue: (n, s) => `${n} რაუნდი · ${s} წამი თითო მინიშნებაზე`,
    untimed: (n) => `${n} რაუნდი · დროის გარეშე`,
    rules: {
      moneyDrop: "იწყებ {start} მონეტით. ყველა მონეტა პასუხებზე გაანაწილე: დარჩება მხოლოდ ის, რაც სწორ პასუხზე დადე. თუ დროის ამოწურვისას არაფერი გიდევს, თამაში სრულდება.",
      trueFalse: "გადაწყვიტე, ფაქტი მართალია თუ მცდარი. თითო სწორი პასუხი ერთი ქულაა; დროის ამოწურვა შეცდომად ითვლება.",
      clues: "გამოიცანი პასუხი რაც შეიძლება ცოტა მინიშნებით. შეცდომა შემდეგ მინიშნებას ხსნის, ადრეული პასუხი კი მეტ ქულას გაძლევს.",
      countdown: "დაწერე ყველა პასუხი, რომელიც იცი. მცირე შეცდომა დასაშვებია. თითო ნაპოვნი პასუხი ერთი ქულაა.",
      putInOrder: "დაალაგე სწორი თანმიმდევრობით და გაგზავნე. თითო რაუნდში ერთი ცდა გაქვს.",
      imposter: "აირჩიე ყველა სწორი პასუხი და არაფერი ზედმეტი. ქულას მხოლოდ ზუსტი არჩევანი იძლევა.",
      careerPath: "ნახე კლუბები და დაასახელე ფეხბურთელი. თითო რაუნდში ერთი ცდა გაქვს.",
      highLow: "თითო წყვილში უფრო დიდი რიცხვი აირჩიე. ერთი შეცდომა რაუნდს ასრულებს; ქულისთვის ყველა წყვილი უნდა გაიარო.",
      footballLogic: "სურათებით გამოიცანი პასუხი. თითო რაუნდში ერთი ცდა გაქვს.",
      cardDetective: "თითო ბარათი {start} ქულით იწყება. მინიშნებები და არასწორი სახელები ქულებს გაკლებს; რაც ფეხბურთელის გამოცნობისას დაგრჩება, ის არის შენი ქულა.",
      missingXi: "დააჭირე მაისურს და დაასახელე, ვინ დაიწყო იქ. თითო სწორი სახელი ერთი ქულაა; სამი შეცდომა შემადგენლობას ასრულებს.",
      passChain: "დააკავშირე ორი ფეხბურთელი თანაგუნდელებით, თითო სახელით. თითო ამოხსნილი ჯაჭვი ერთი ქულაა.",
    },
  },
  tr: {
    timed: (n, s) => `${n} tur · her biri ${s} sn`,
    perClue: (n, s) => `${n} tur · ipucu başına ${s} sn`,
    untimed: (n) => `${n} tur · süre yok`,
    rules: {
      moneyDrop: "{start} jetonla başlarsın. Hepsini cevaplara dağıt: yalnızca doğru cevaptaki jetonlar kalır. Süre bittiğinde hiçbir şey koymadıysan oyun biter.",
      trueFalse: "Her bilginin doğru mu yanlış mı olduğuna karar ver. Her doğru cevap bir puan; süre biterse yanlış sayılır.",
      clues: "Cevabı olabildiğince az ipucuyla bul. Yanlış tahmin sonraki ipucunu açar, erken cevap daha çok puan getirir.",
      countdown: "Bildiğin tüm cevapları yaz. Küçük yazım hataları sorun değil. Bulunan her cevap bir puan.",
      putInOrder: "Öğeleri doğru sıraya koy ve gönder. Her turda tek hakkın var.",
      imposter: "Tüm doğru cevapları seç, fazlasını seçme. Yalnızca tam set puan getirir.",
      careerPath: "Kulüplere bak ve oyuncuyu bil. Her turda tek tahmin hakkın var.",
      highLow: "Her eşleşmede yüksek olan sayıyı seç. Tek yanlış turu bitirir; puan için tüm eşleşmeleri geç.",
      footballLogic: "Görsellerden cevabı çıkar. Her turda tek tahmin hakkın var.",
      cardDetective: "Her kart {start} puanla başlar. İpuçları ve yanlış isimler puan götürür; oyuncuyu bildiğinde kalan puan senindir.",
      missingXi: "Bir formaya dokun ve orada kimin başladığını yaz. Her doğru isim bir puan; üç yanlış kadroyu bitirir.",
      passChain: "İki oyuncuyu takım arkadaşları üzerinden, her seferinde bir isimle bağla. Çözülen her zincir bir puan.",
    },
  },
  ru: {
    timed: (n, s) => `Раундов: ${n} · ${s} с на каждый`,
    perClue: (n, s) => `Раундов: ${n} · ${s} с на подсказку`,
    untimed: (n) => `Раундов: ${n} · без таймера`,
    rules: {
      moneyDrop: "На старте у тебя монет: {start}. Расставь их все по ответам: останется только то, что лежит на верном. Если к концу времени не поставить ничего, игра закончится.",
      trueFalse: "Реши, правда это или ложь. Каждый верный ответ — очко; если время вышло, это промах.",
      clues: "Угадай ответ по как можно меньшему числу подсказок. Ошибка открывает следующую подсказку, а ранний ответ приносит больше очков.",
      countdown: "Пиши все ответы, которые знаешь. Мелкие опечатки не страшны. Каждый найденный ответ — очко.",
      putInOrder: "Расставь всё в правильном порядке и отправь. На раунд одна попытка.",
      imposter: "Выбери все верные ответы и ничего лишнего. Очки даёт только точный набор.",
      careerPath: "Посмотри на клубы и назови игрока. На раунд одна попытка.",
      highLow: "В каждой паре выбери большее число. Одна ошибка завершает раунд; чтобы получить очко, пройди все пары.",
      footballLogic: "Угадай ответ по картинкам. На раунд одна попытка.",
      cardDetective: "У каждой карточки на старте {start} очков. Подсказки и неверные имена отнимают очки; сколько останется, когда назовёшь игрока, столько и получишь.",
      missingXi: "Нажми на футболку и назови, кто там вышел в старте. Каждое верное имя — очко; три ошибки завершают состав.",
      passChain: "Соедини двух игроков через партнёров по команде, по одному имени. Каждая решённая цепочка — очко.",
    },
  },
  pt: {
    timed: (n, s) => `${n} ${n === 1 ? "rodada" : "rodadas"} · ${s} s cada`,
    perClue: (n, s) => `${n} ${n === 1 ? "rodada" : "rodadas"} · ${s} s por dica`,
    untimed: (n) => `${n} ${n === 1 ? "rodada" : "rodadas"} · sem relógio`,
    rules: {
      moneyDrop: "Você começa com {start} moedas. Distribua todas entre as respostas: só fica o que estiver na certa. Se nada estiver apostado quando o tempo acabar, a partida termina.",
      trueFalse: "Decida se cada fato é verdadeiro ou falso. Cada acerto vale um ponto; ficar sem tempo conta como erro.",
      clues: "Descubra a resposta com o mínimo de dicas. Um erro abre a próxima dica, e acertar cedo vale mais.",
      countdown: "Digite todas as respostas que souber. Pequenos erros de grafia são aceitos. Cada resposta encontrada vale um ponto.",
      putInOrder: "Coloque os itens na ordem certa e envie. Você tem uma tentativa por rodada.",
      imposter: "Escolha todas as respostas certas e nenhuma a mais. Só o conjunto exato pontua.",
      careerPath: "Leia os clubes e diga quem é o jogador. Você tem um palpite por rodada.",
      highLow: "Escolha o número maior de cada par. Um erro encerra a rodada; passe por todos os pares para pontuar.",
      footballLogic: "Descubra a resposta pelas imagens. Você tem um palpite por rodada.",
      cardDetective: "Cada carta começa com {start} pontos. Dicas e nomes errados custam pontos; o que sobrar quando você acertar é a sua pontuação.",
      missingXi: "Toque em uma camisa e diga quem foi titular ali. Cada acerto vale um ponto; três erros encerram a escalação.",
      passChain: "Ligue os dois jogadores por companheiros de time, um nome por vez. Cada cadeia resolvida vale um ponto.",
    },
  },
  de: {
    timed: (n, s) => `${n} ${n === 1 ? "Runde" : "Runden"} · je ${s} s`,
    perClue: (n, s) => `${n} ${n === 1 ? "Runde" : "Runden"} · ${s} s pro Hinweis`,
    untimed: (n) => `${n} ${n === 1 ? "Runde" : "Runden"} · ohne Zeitlimit`,
    rules: {
      moneyDrop: "Du startest mit {start} Münzen. Verteile alle auf die Antworten: Nur was auf der richtigen liegt, bleibt. Liegt bei Zeitablauf nichts, endet das Spiel.",
      trueFalse: "Entscheide, ob jede Aussage wahr oder falsch ist. Jede richtige Antwort ist ein Punkt; Zeitablauf zählt als Fehler.",
      clues: "Errate die Antwort mit möglichst wenigen Hinweisen. Ein Fehlversuch öffnet den nächsten Hinweis, frühe Antworten bringen mehr Punkte.",
      countdown: "Tippe alle Antworten, die du kennst. Kleine Tippfehler sind okay. Jede gefundene Antwort ist ein Punkt.",
      putInOrder: "Bring alles in die richtige Reihenfolge und schick sie ab. Du hast einen Versuch pro Runde.",
      imposter: "Wähle alle richtigen Antworten und keine weitere. Nur die genaue Auswahl zählt.",
      careerPath: "Sieh dir die Vereine an und nenne den Spieler. Du hast einen Versuch pro Runde.",
      highLow: "Wähle in jedem Paar die höhere Zahl. Ein Fehler beendet die Runde; für den Punkt musst du alle Paare schaffen.",
      footballLogic: "Finde die Antwort anhand der Bilder. Du hast einen Versuch pro Runde.",
      cardDetective: "Jede Karte startet mit {start} Punkten. Hinweise und falsche Namen kosten Punkte; was beim richtigen Namen übrig ist, zählt.",
      missingXi: "Tippe auf ein Trikot und nenne, wer dort in der Startelf stand. Jeder richtige Name ist ein Punkt; drei Fehler beenden die Startelf.",
      passChain: "Verbinde die beiden Spieler über Mitspieler, Name für Name. Jede gelöste Kette ist ein Punkt.",
    },
  },
  fr: {
    timed: (n, s) => `${n} ${n === 1 ? "manche" : "manches"} · ${s} s chacune`,
    perClue: (n, s) => `${n} ${n === 1 ? "manche" : "manches"} · ${s} s par indice`,
    untimed: (n) => `${n} ${n === 1 ? "manche" : "manches"} · sans chrono`,
    rules: {
      moneyDrop: "Tu commences avec {start} pièces. Répartis-les toutes sur les réponses : seul ce qui est sur la bonne reste. Si rien n’est placé à la fin du temps, la partie s’arrête.",
      trueFalse: "Dis si chaque affirmation est vraie ou fausse. Chaque bonne réponse vale un point ; si le temps s’écoule, c’est raté.",
      clues: "Trouve la réponse avec le moins d’indices possible. Une erreur ouvre l’indice suivant, et répondre tôt rapporte plus.",
      countdown: "Tape toutes les réponses que tu connais. Les petites fautes passent. Chaque réponse trouvée vale un point.",
      putInOrder: "Mets les éléments dans le bon ordre et valide. Tu as un essai par manche.",
      imposter: "Choisis toutes les bonnes réponses et rien d’autre. Seule la sélection exacte rapporte.",
      careerPath: "Lis les clubs et nomme le joueur. Tu as un essai par manche.",
      highLow: "Choisis le nombre le plus élevé de chaque paire. Une erreur termine la manche ; réussis toutes les paires pour marquer.",
      footballLogic: "Trouve la réponse à partir des images. Tu as un essai par manche.",
      cardDetective: "Chaque carte commence avec {start} points. Les indices et les mauvais noms coûtent des points ; ce qu’il reste quand tu trouves le joueur est ton score.",
      missingXi: "Touche un maillot et dis qui y était titulaire. Chaque bon nom vale un point ; trois erreurs terminent l’équipe.",
      passChain: "Relie les deux joueurs par des coéquipiers, un nom à la fois. Chaque chaîne résolue vale un point.",
    },
  },
  el: {
    timed: (n, s) => `${n} ${n === 1 ? "γύρος" : "γύροι"} · ${s} δ. ο καθένας`,
    perClue: (n, s) => `${n} ${n === 1 ? "γύρος" : "γύροι"} · ${s} δ. ανά στοιχείο`,
    untimed: (n) => `${n} ${n === 1 ? "γύρος" : "γύροι"} · χωρίς χρόνο`,
    rules: {
      moneyDrop: "Ξεκινάς με {start} νομίσματα. Μοίρασέ τα όλα στις απαντήσεις: μένει μόνο ό,τι είναι στη σωστή. Αν δεν έχεις βάλει τίποτα όταν τελειώσει ο χρόνος, το παιχνίδι τελειώνει.",
      trueFalse: "Αποφάσισε αν κάθε πληροφορία είναι σωστή ή λάθος. Κάθε σωστή απάντηση είναι ένας πόντος· αν τελειώσει ο χρόνος, μετράει ως λάθος.",
      clues: "Βρες την απάντηση με όσο λιγότερα στοιχεία γίνεται. Ένα λάθος ανοίγει το επόμενο στοιχείο, και οι γρήγορες απαντήσεις δίνουν περισσότερους πόντους.",
      countdown: "Γράψε όσες απαντήσεις ξέρεις. Μικρά ορθογραφικά λάθη δεν πειράζουν. Κάθε απάντηση είναι ένας πόντος.",
      putInOrder: "Βάλε τα στοιχεία στη σωστή σειρά και στείλε. Έχεις μία προσπάθεια ανά γύρο.",
      imposter: "Διάλεξε όλες τις σωστές απαντήσεις και καμία άλλη. Μόνο η ακριβής επιλογή δίνει πόντο.",
      careerPath: "Δες τις ομάδες και πες ποιος είναι ο παίκτης. Έχεις μία προσπάθεια ανά γύρο.",
      highLow: "Διάλεξε τον μεγαλύτερο αριθμό σε κάθε ζευγάρι. Ένα λάθος τελειώνει τον γύρο· πέρνα όλα τα ζευγάρια για τον πόντο.",
      footballLogic: "Βρες την απάντηση από τις εικόνες. Έχεις μία προσπάθεια ανά γύρο.",
      cardDetective: "Κάθε κάρτα ξεκινά με {start} πόντους. Τα στοιχεία και τα λάθος ονόματα κοστίζουν πόντους· όσοι μείνουν όταν βρεις τον παίκτη είναι το σκορ σου.",
      missingXi: "Πάτησε μια φανέλα και πες ποιος ξεκίνησε εκεί. Κάθε σωστό όνομα είναι ένας πόντος· τρία λάθη τελειώνουν την ενδεκάδα.",
      passChain: "Σύνδεσε τους δύο παίκτες μέσα από συμπαίκτες, ένα όνομα κάθε φορά. Κάθε λυμένη αλυσίδα είναι ένας πόντος.",
    },
  },
  ar: {
    timed: (n, s) => `الجولات: ${n} · ${s} ثانية لكل جولة`,
    perClue: (n, s) => `الجولات: ${n} · ${s} ثانية لكل تلميح`,
    untimed: (n) => `الجولات: ${n} · بلا توقيت`,
    rules: {
      moneyDrop: "تبدأ ومعك {start} قطعة نقدية. وزّعها كلها على الإجابات: لا يبقى لك إلا ما وضعته على الإجابة الصحيحة. إذا لم تضع شيئًا عند انتهاء الوقت، تنتهي المحاولة.",
      trueFalse: "حدّد ما إذا كانت كل معلومة صحيحة أم خاطئة. تُحتسب نقطة لكل إجابة صحيحة، ويُحتسب نفاد الوقت إجابة خاطئة.",
      clues: "سمِّ الإجابة بأقل عدد ممكن من التلميحات. يفتح التخمين الخاطئ التلميح التالي، وتمنح الإجابات المبكرة نقاطا أكثر.",
      countdown: "اكتب كل إجابة تعرفها. لا بأس ببعض الأخطاء الإملائية البسيطة. كل إجابة تجدها تمنحك نقطة.",
      putInOrder: "رتّب العناصر بالترتيب الصحيح ثم أرسل إجابتك. لديك محاولة واحدة في كل جولة.",
      imposter: "اختر كل الإجابات الصحيحة دون سواها. لا تُحتسب النقاط إلا إذا اخترت المجموعة الصحيحة تماما.",
      careerPath: "اقرأ أسماء الأندية وخمّن اللاعب. لديك تخمين واحد في كل جولة.",
      highLow: "اختر العدد الأكبر في كل زوج. ينهي الاختيار الخاطئ الجولة، ولا تحرز نقاطا إلا إذا اخترت العدد الأكبر في كل زوج.",
      footballLogic: "استنتج الإجابة من الصور. لديك تخمين واحد في كل جولة.",
      cardDetective: "تبدأ كل بطاقة بـ {start} نقطة. تستهلك التلميحات والأسماء الخاطئة نقاطا؛ وما يتبقى عند تسمية اللاعب هو رصيدك.",
      missingXi: "اضغط على قميص وسمِّ اللاعب الذي بدأ في ذلك المركز. كل اسم صحيح يمنحك نقطة؛ وتنتهي الجولة بعد ثلاثة أسماء خاطئة.",
      passChain: "اربط بين اللاعبين عبر زملائهما في الفريق، اسما بعد اسم. كل سلسلة تحلها تمنحك نقطة.",
    },
  },
  it: {
    timed: (n, s) => `${n} round · ${s} s ciascuno`,
    perClue: (n, s) => `${n} round · ${s} s per indizio`,
    untimed: (n) => `${n} round · senza tempo`,
    rules: {
      moneyDrop: "Parti con {start} monete. Distribuiscile tutte sulle risposte: resta solo ciò che è su quella giusta. Se allo scadere non hai puntato nulla, la partita finisce.",
      trueFalse: "Decidi se ogni fatto è vero o falso. Ogni risposta giusta vale un punto; se scade il tempo, conta come errore.",
      clues: "Trova la risposta con meno indizi possibile. Un errore apre l'indizio successivo, e indovinare prima vale di più.",
      countdown: "Scrivi tutte le risposte che conosci. I piccoli errori di scrittura vanno bene. Ogni risposta trovata vale un punto.",
      putInOrder: "Metti gli elementi nell'ordine giusto e invia. Hai un tentativo per round.",
      imposter: "Scegli tutte le risposte corrette e nessun'altra. Vale solo la selezione esatta.",
      careerPath: "Leggi i club e indovina il calciatore. Hai un tentativo per round.",
      highLow: "Scegli il numero più alto di ogni coppia. Un errore chiude il round; supera tutte le coppie per fare punto.",
      footballLogic: "Trova la risposta dalle immagini. Hai un tentativo per round.",
      cardDetective: "Ogni carta parte da {start} punti. Gli indizi e i nomi sbagliati costano punti; quelli che restano quando indovini sono il tuo punteggio.",
      missingXi: "Tocca una maglia e di' chi ha giocato lì da titolare. Ogni nome giusto vale un punto; tre errori chiudono la formazione.",
      passChain: "Collega i due calciatori attraverso i compagni di squadra, un nome alla volta. Ogni catena risolta vale un punto.",
    },
  },
  id: {
    timed: (n, s) => `${n} ronde · ${s} dtk per ronde`,
    perClue: (n, s) => `${n} ronde · ${s} dtk per petunjuk`,
    untimed: (n) => `${n} ronde · tanpa batas waktu`,
    rules: {
      moneyDrop: "Kamu mulai dengan {start} koin. Taruh semuanya pada jawaban: hanya koin di jawaban yang benar yang tersisa. Jika belum ada koin yang ditaruh saat waktu habis, permainan berakhir.",
      trueFalse: "Tentukan apakah setiap fakta benar atau salah. Setiap jawaban benar bernilai satu poin; kehabisan waktu dihitung salah.",
      clues: "Tebak jawabannya dengan petunjuk sesedikit mungkin. Tebakan salah membuka petunjuk berikutnya, dan menebak lebih awal memberi poin lebih banyak.",
      countdown: "Ketik semua jawaban yang kamu tahu. Sedikit salah ketik tidak masalah. Setiap jawaban yang ditemukan bernilai satu poin.",
      putInOrder: "Susun semuanya dalam urutan yang benar, lalu kirim. Kamu punya satu kesempatan per ronde.",
      imposter: "Pilih semua jawaban yang benar dan jangan pilih yang lain. Poin hanya didapat jika pilihanmu tepat semua.",
      careerPath: "Lihat daftar klubnya dan sebutkan pemainnya. Kamu punya satu tebakan per ronde.",
      highLow: "Pilih angka yang lebih tinggi di setiap pasangan. Satu pilihan salah mengakhiri ronde; selesaikan semua pasangan untuk mendapat poin.",
      footballLogic: "Temukan jawabannya dari gambar. Kamu punya satu tebakan per ronde.",
      cardDetective: "Setiap kartu mulai dengan {start} poin. Petunjuk dan nama yang salah mengurangi poin; sisa poin saat kamu menebak pemainnya adalah skormu.",
      missingXi: "Ketuk jersey lalu sebutkan pemain yang menjadi starter di posisi itu. Setiap nama yang benar bernilai satu poin; tiga nama salah mengakhiri susunan pemain itu.",
      passChain: "Hubungkan kedua pemain lewat rekan setim, satu nama demi satu nama. Setiap rantai yang selesai bernilai satu poin.",
    },
  },
};

/** A daily's length line and key rule; null for a game that explains itself (or that this build does not know). */
export function dailyStartCopy(session: DailyChallengeSession, rounds: number, locale: string): { length: string; rule: string; timed: boolean } | null {
  const copy = COPY[locale as Locale] ?? COPY.en;
  if (session.challengeType === "statSniper" || session.challengeType === "fifaCards") return null;
  const rule = copy.rules[session.challengeType];
  if (!rule) return null;
  const start = session.challengeType === "moneyDrop" ? session.startingMoney : session.challengeType === "cardDetective" ? session.startCoins : 0;
  const seconds = secondsEach(session);
  return {
    length: session.challengeType === "clues" ? copy.perClue(rounds, session.secondsPerClueStep) : seconds === null ? copy.untimed(rounds) : copy.timed(rounds, seconds),
    rule: rule.replace("{start}", start.toLocaleString()),
    timed: seconds !== null,
  };
}

function secondsEach(session: DailyChallengeSession): number | null {
  if ("secondsPerQuestion" in session) return session.secondsPerQuestion;
  if ("secondsPerRound" in session) return session.secondsPerRound;
  if ("secondsPerClueStep" in session) return session.secondsPerClueStep;
  if ("secondsPerSquad" in session) return session.secondsPerSquad;
  if ("secondsPerPuzzle" in session) return session.secondsPerPuzzle;
  return null;
}
