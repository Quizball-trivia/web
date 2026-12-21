import { asWordLocale, type WordLocale } from "@/features/wordgames/copy";

/** Countdown and Career Path played against someone: the lines their own screens add to the shared room copy. */
const en = {
  countdown: {
    brand: ["Countdown", "duel"], rule: "Same list for both of you. Whoever names an answer first takes it.", listOf: (n: number, of: number) => `List ${n} / ${of}`,
    found: (n: number, of: number) => `${n} of ${of} named`, placeholder: "Type an answer", nothing: "Nobody has named one yet",
    refused: { not_on_list: "Not on the list", already_taken: "Your rival has that one", already_yours: "You already have that one" },
    closed: "Time’s up", cleared: "Every answer named!", missed: "Nobody named", next: "Next list coming…", last: "That was the last list", stat: "Answers",
  },
  career: {
    brand: ["Career", "Path"], rule: "Same career for both of you. The first to name the footballer takes the point.", careerOf: (n: number, of: number) => `${n} / ${of}`,
    question: "Whose career is this?", tries: (n: number) => (n === 1 ? "1 try left" : `${n} tries left`), wrong: (n: number) => (n === 1 ? "Not him. 1 try left" : `Not him. ${n} tries left`),
    pass: "I don’t know", passed: "You passed. Your rival is still thinking…", out: "No tries left. Your rival is still thinking…", rivalOut: "Your rival is out of this one",
    you: "You got it first!", rival: "Your rival got it first", nobody: "Nobody got it", next: "Next career coming…", last: "That was the last one", stat: "Careers named",
  },
};
export type ClaimCopy = typeof en;

const COPY: Record<WordLocale, ClaimCopy> = {
  en,
  es: {
    countdown: {
      brand: ["Contrarreloj", "futbolera"], rule: "La misma lista para los dos. Quien nombra primero una respuesta, se la queda.", listOf: (n, of) => `Lista ${n} / ${of}`,
      found: (n, of) => `${n} de ${of} nombradas`, placeholder: "Escribe una respuesta", nothing: "Todavía nadie nombró ninguna",
      refused: { not_on_list: "No está en la lista", already_taken: "Esa ya la tiene tu rival", already_yours: "Esa ya la tienes" },
      closed: "Se acabó el tiempo", cleared: "¡Todas nombradas!", missed: "Nadie nombró", next: "Ya viene la próxima lista…", last: "Era la última lista", stat: "Respuestas",
    },
    career: {
      brand: ["Trayectoria", "duelo"], rule: "La misma carrera para los dos. Quien nombra primero al futbolista se lleva el punto.", careerOf: (n, of) => `${n} / ${of}`,
      question: "¿De quién es esta carrera?", tries: (n) => (n === 1 ? "Te queda 1 intento" : `Te quedan ${n} intentos`), wrong: (n) => (n === 1 ? "No es él. Te queda 1 intento" : `No es él. Te quedan ${n} intentos`),
      pass: "No lo sé", passed: "Pasaste. Tu rival sigue pensando…", out: "Sin intentos. Tu rival sigue pensando…", rivalOut: "Tu rival quedó fuera de esta",
      you: "¡Lo dijiste primero!", rival: "Tu rival lo dijo primero", nobody: "Nadie lo supo", next: "Ya viene la próxima carrera…", last: "Era la última", stat: "Carreras acertadas",
    },
  },
  ka: {
    countdown: {
      brand: ["უკუთვლა", "დუელი"], rule: "ორივეს ერთი სია გაქვთ. პასუხს ის იღებს, ვინც პირველი დაასახელებს.", listOf: (n, of) => `სია ${n} / ${of}`,
      found: (n, of) => `დასახელდა ${n} / ${of}`, placeholder: "დაწერე პასუხი", nothing: "ჯერ არავის არაფერი დაუსახელებია",
      refused: { not_on_list: "სიაში არ არის", already_taken: "ეს უკვე მეტოქემ დაასახელა", already_yours: "ეს უკვე დაასახელე" },
      closed: "დრო ამოიწურა", cleared: "ყველა პასუხი დასახელდა!", missed: "ვერავინ დაასახელა", next: "შემდეგი სია მოდის…", last: "ეს ბოლო სია იყო", stat: "პასუხები",
    },
    career: {
      brand: ["კარიერული", "გზა"], rule: "ორივეს ერთი კარიერა გაქვთ. ქულას ის იღებს, ვინც ფეხბურთელს პირველი დაასახელებს.", careerOf: (n, of) => `${n} / ${of}`,
      question: "ვისი კარიერაა?", tries: (n) => `დარჩა ${n} ცდა`, wrong: (n) => `ის არ არის. დარჩა ${n} ცდა`,
      pass: "არ ვიცი", passed: "გამოტოვე. მეტოქე ჯერ ფიქრობს…", out: "ცდები აღარ დაგრჩა. მეტოქე ჯერ ფიქრობს…", rivalOut: "მეტოქე ამ კარიერაში გავარდა",
      you: "პირველმა შენ გამოიცანი!", rival: "პირველმა მეტოქემ გამოიცნო", nobody: "ვერავინ გამოიცნო", next: "შემდეგი კარიერა მოდის…", last: "ეს ბოლო იყო", stat: "გამოცნობილი",
    },
  },
  tr: {
    countdown: {
      brand: ["Geri", "Sayım"], rule: "İkinize de aynı liste. Bir cevabı ilk söyleyen onu alır.", listOf: (n, of) => `Liste ${n} / ${of}`,
      found: (n, of) => `${of} cevaptan ${n} tanesi bulundu`, placeholder: "Bir cevap yaz", nothing: "Henüz kimse cevap bulamadı",
      refused: { not_on_list: "Listede yok", already_taken: "Onu rakibin aldı", already_yours: "Onu zaten buldun" },
      closed: "Süre doldu", cleared: "Bütün cevaplar bulundu!", missed: "Kimsenin bulamadığı", next: "Sıradaki liste geliyor…", last: "Bu son listeydi", stat: "Cevap",
    },
    career: {
      brand: ["Kariyer", "Yolu"], rule: "İkinize de aynı kariyer. Futbolcuyu ilk bilen puanı alır.", careerOf: (n, of) => `${n} / ${of}`,
      question: "Bu kimin kariyeri?", tries: (n) => `${n} hakkın kaldı`, wrong: (n) => `O değil. ${n} hakkın kaldı`,
      pass: "Bilmiyorum", passed: "Pas geçtin. Rakibin hâlâ düşünüyor…", out: "Hakkın kalmadı. Rakibin hâlâ düşünüyor…", rivalOut: "Rakibin bu turda devre dışı",
      you: "İlk sen bildin!", rival: "İlk rakibin bildi", nobody: "Kimse bilemedi", next: "Sıradaki kariyer geliyor…", last: "Bu sonuncusuydu", stat: "Bilinen kariyer",
    },
  },
  ru: {
    countdown: {
      brand: ["Обратный", "отсчет"], rule: "У вас один список. Кто первым назвал ответ, тот его и забрал.", listOf: (n, of) => `Список ${n} / ${of}`,
      found: (n, of) => `Названо ${n} из ${of}`, placeholder: "Введи ответ", nothing: "Пока никто ничего не назвал",
      refused: { not_on_list: "Этого нет в списке", already_taken: "Этот ответ уже у соперника", already_yours: "Этот ответ уже твой" },
      closed: "Время вышло", cleared: "Названы все ответы!", missed: "Никто не назвал", next: "Следующий список скоро…", last: "Это был последний список", stat: "Ответы",
    },
    career: {
      brand: ["Путь", "карьеры"], rule: "У вас одна карьера. Очко получит тот, кто первым назовёт футболиста.", careerOf: (n, of) => `${n} / ${of}`,
      question: "Чья это карьера?", tries: (n) => `Осталось попыток: ${n}`, wrong: (n) => `Не он. Осталось попыток: ${n}`,
      pass: "Не знаю", passed: "Пропуск. Соперник ещё думает…", out: "Попыток нет. Соперник ещё думает…", rivalOut: "Соперник выбыл из этой карьеры",
      you: "Ты назвал первым!", rival: "Соперник назвал первым", nobody: "Никто не угадал", next: "Следующая карьера скоро…", last: "Это была последняя", stat: "Угадано карьер",
    },
  },
  pt: {
    countdown: {
      brand: ["Contagem", "regressiva"], rule: "A mesma lista para os dois. Quem disser uma resposta primeiro fica com ela.", listOf: (n, of) => `Lista ${n} / ${of}`,
      found: (n, of) => `${n} de ${of} respostas`, placeholder: "Digite uma resposta", nothing: "Ninguém acertou nada ainda",
      refused: { not_on_list: "Não está na lista", already_taken: "Essa já é do adversário", already_yours: "Essa você já tem" },
      closed: "Acabou o tempo", cleared: "Todas as respostas encontradas!", missed: "Ninguém disse", next: "Próxima lista chegando…", last: "Era a última lista", stat: "Respostas",
    },
    career: {
      brand: ["Caminho", "da carreira"], rule: "A mesma carreira para os dois. Quem disser o jogador primeiro leva o ponto.", careerOf: (n, of) => `${n} / ${of}`,
      question: "De quem é esta carreira?", tries: (n) => (n === 1 ? "Resta 1 tentativa" : `Restam ${n} tentativas`), wrong: (n) => (n === 1 ? "Não é ele. Resta 1 tentativa" : `Não é ele. Restam ${n} tentativas`),
      pass: "Não sei", passed: "Você passou. O adversário ainda está pensando…", out: "Sem tentativas. O adversário ainda está pensando…", rivalOut: "O adversário está fora desta",
      you: "Você acertou primeiro!", rival: "O adversário acertou primeiro", nobody: "Ninguém acertou", next: "Próxima carreira chegando…", last: "Era a última", stat: "Carreiras certas",
    },
  },
  de: {
    countdown: {
      brand: ["Countdown", "Duell"], rule: "Dieselbe Liste für euch beide. Wer eine Antwort zuerst nennt, bekommt sie.", listOf: (n, of) => `Liste ${n} / ${of}`,
      found: (n, of) => `${n} von ${of} genannt`, placeholder: "Antwort eingeben", nothing: "Noch keine Antwort genannt",
      refused: { not_on_list: "Steht nicht auf der Liste", already_taken: "Die hat schon dein Gegner", already_yours: "Die hast du schon" },
      closed: "Zeit abgelaufen", cleared: "Alle Antworten genannt!", missed: "Von niemandem genannt", next: "Gleich kommt die nächste Liste…", last: "Das war die letzte Liste", stat: "Antworten",
    },
    career: {
      brand: ["Karrierestationen", "Duell"], rule: "Dieselbe Karriere für euch beide. Wer den Spieler zuerst nennt, bekommt den Punkt.", careerOf: (n, of) => `${n} / ${of}`,
      question: "Wessen Karriere ist das?", tries: (n) => (n === 1 ? "Noch 1 Versuch" : `Noch ${n} Versuche`), wrong: (n) => (n === 1 ? "Er ist es nicht. Noch 1 Versuch" : `Er ist es nicht. Noch ${n} Versuche`),
      pass: "Weiß ich nicht", passed: "Du hast gepasst. Dein Gegner überlegt noch…", out: "Keine Versuche mehr. Dein Gegner überlegt noch…", rivalOut: "Dein Gegner ist hier raus",
      you: "Du warst schneller!", rival: "Dein Gegner war schneller", nobody: "Niemand wusste es", next: "Gleich kommt die nächste Karriere…", last: "Das war die letzte", stat: "Erratene Karrieren",
    },
  },
  fr: {
    countdown: {
      brand: ["Cite le plus", "de joueurs"], rule: "La même liste pour vous deux. Le premier à donner une réponse la garde.", listOf: (n, of) => `Liste ${n} / ${of}`,
      found: (n, of) => `${n} sur ${of} trouvées`, placeholder: "Saisis une réponse", nothing: "Aucune réponse pour l’instant",
      refused: { not_on_list: "Pas dans la liste", already_taken: "Ton adversaire l’a déjà", already_yours: "Tu l’as déjà" },
      closed: "Temps écoulé", cleared: "Toutes les réponses sont trouvées !", missed: "Personne n’a trouvé", next: "La liste suivante arrive…", last: "C’était la dernière liste", stat: "Réponses",
    },
    career: {
      brand: ["Parcours", "du joueur"], rule: "Le même parcours pour vous deux. Le premier à nommer le joueur marque le point.", careerOf: (n, of) => `${n} / ${of}`,
      question: "À qui est ce parcours ?", tries: (n) => (n === 1 ? "Encore 1 essai" : `Encore ${n} essais`), wrong: (n) => (n === 1 ? "Ce n’est pas lui. Encore 1 essai" : `Ce n’est pas lui. Encore ${n} essais`),
      pass: "Je ne sais pas", passed: "Tu as passé. Ton adversaire réfléchit encore…", out: "Plus d’essais. Ton adversaire réfléchit encore…", rivalOut: "Ton adversaire est éliminé sur celui-ci",
      you: "Tu as trouvé en premier !", rival: "Ton adversaire a trouvé en premier", nobody: "Personne n’a trouvé", next: "Le parcours suivant arrive…", last: "C’était le dernier", stat: "Parcours trouvés",
    },
  },
  el: {
    countdown: {
      brand: ["Ονόμασε", "ποδοσφαιριστές"], rule: "Η ίδια λίστα και για τους δύο. Όποιος πει πρώτος μια απάντηση, την κερδίζει.", listOf: (n, of) => `Λίστα ${n} / ${of}`,
      found: (n, of) => `Βρέθηκαν ${n} από ${of}`, placeholder: "Γράψε μια απάντηση", nothing: "Κανείς δεν έχει βρει κάτι ακόμη",
      refused: { not_on_list: "Δεν είναι στη λίστα", already_taken: "Την έχει ήδη ο αντίπαλος", already_yours: "Την έχεις ήδη" },
      closed: "Τέλος χρόνου", cleared: "Βρέθηκαν όλες οι απαντήσεις!", missed: "Δεν τις βρήκε κανείς", next: "Έρχεται η επόμενη λίστα…", last: "Ήταν η τελευταία λίστα", stat: "Απαντήσεις",
    },
    career: {
      brand: ["Βρες τον παίκτη", "από την καριέρα"], rule: "Η ίδια καριέρα και για τους δύο. Όποιος πει πρώτος τον ποδοσφαιριστή παίρνει τον πόντο.", careerOf: (n, of) => `${n} / ${of}`,
      question: "Ποιανού είναι αυτή η καριέρα;", tries: (n) => (n === 1 ? "Απομένει 1 προσπάθεια" : `Απομένουν ${n} προσπάθειες`), wrong: (n) => (n === 1 ? "Δεν είναι αυτός. Απομένει 1 προσπάθεια" : `Δεν είναι αυτός. Απομένουν ${n} προσπάθειες`),
      pass: "Δεν ξέρω", passed: "Πήγες πάσο. Ο αντίπαλος σκέφτεται ακόμη…", out: "Τέλος οι προσπάθειες. Ο αντίπαλος σκέφτεται ακόμη…", rivalOut: "Ο αντίπαλος είναι εκτός σε αυτήν",
      you: "Το βρήκες πρώτος!", rival: "Το βρήκε πρώτος ο αντίπαλος", nobody: "Δεν το βρήκε κανείς", next: "Έρχεται η επόμενη καριέρα…", last: "Ήταν η τελευταία", stat: "Καριέρες που βρέθηκαν",
    },
  },
  id: {
  countdown: {
    brand: ["Duel", "Hitung Mundur"], rule: "Kalian berdua mendapat daftar yang sama. Siapa yang lebih dulu menyebutkan jawaban akan mendapatkannya.", listOf: (n: number, of: number) => `Daftar ${n} / ${of}`,
    found: (n: number, of: number) => `${n} dari ${of} disebut`, placeholder: "Ketik jawaban", nothing: "Belum ada yang menyebut jawaban",
    refused: { not_on_list: "Tidak ada di daftar", already_taken: "Lawanmu sudah mengambilnya", already_yours: "Kamu sudah memilikinya" },
    closed: "Waktu habis", cleared: "Semua jawaban sudah disebut!", missed: "Tidak ada yang menyebut jawaban", next: "Daftar berikutnya segera hadir…", last: "Itu daftar terakhir", stat: "Jawaban",
  },
  career: {
    brand: ["Jejak", "Karier"], rule: "Kalian berdua mendapat perjalanan karier yang sama. Siapa pun yang lebih dulu menyebut nama pemain sepak bola mendapat poin.", careerOf: (n: number, of: number) => `${n} / ${of}`,
    question: "Siapa pemain dengan perjalanan karier ini?", tries: (n: number) => (n === 1 ? "1 kesempatan tersisa" : `${n} kesempatan tersisa`), wrong: (n: number) => (n === 1 ? "Bukan dia. Sisa 1 kesempatan" : `Bukan dia. Sisa ${n} kesempatan`),
    pass: "Saya tidak tahu", passed: "Kamu melewatkan giliran. Lawanmu masih berpikir…", out: "Kesempatanmu habis. Lawanmu masih berpikir…", rivalOut: "Lawanmu gugur dari ronde ini",
    you: "Kamu menebaknya lebih dulu!", rival: "Lawanmu menebaknya lebih dulu", nobody: "Tidak ada yang berhasil menebak", next: "Karier berikutnya segera dimulai…", last: "Itu yang terakhir", stat: "Karier yang berhasil disebut",
  },
},
  ar: {
  countdown: {
    brand: ["مبارزة", "العد التنازلي"], rule: "القائمة نفسها لكليكما. من يذكر إجابة أولًا يحصل على النقطة.", listOf: (n: number, of: number) => `القائمة ${n} / ${of}`,
    found: (n: number, of: number) => `تم ذكر ${n} من أصل ${of}`, placeholder: "اكتب إجابة", nothing: "لم يذكر أحد إجابة بعد",
    refused: { not_on_list: "ليست ضمن القائمة", already_taken: "خصمك حصل على هذه الإجابة", already_yours: "لديك هذه الإجابة بالفعل" },
    closed: "انتهى الوقت", cleared: "ذُكرت كل الإجابات!", missed: "لم يذكرها أحد", next: "القائمة التالية قادمة…", last: "كانت تلك آخر قائمة", stat: "الإجابات",
  },
  career: {
    brand: ["مسيرة", "اللاعب"], rule: "المسيرة نفسها لكليكما. أول من يذكر اسم اللاعب يحصل على النقطة.", careerOf: (n: number, of: number) => `${n} / ${of}`,
    question: "لمن هذه المسيرة؟", tries: (n: number) => (n === 1 ? "بقيت محاولة واحدة" : `بقيت ${n} محاولات`), wrong: (n: number) => (n === 1 ? "ليس هو. بقيت محاولة واحدة" : `ليس هو. بقيت ${n} محاولات`),
    pass: "تخطَّ السؤال", passed: "تخطيت السؤال. لا يزال خصمك يفكر…", out: "نفدت محاولاتك. لا يزال خصمك يفكر…", rivalOut: "انتهت محاولات خصمك في هذه الجولة",
    you: "عرفتها أولًا!", rival: "خصمك عرفها أولًا", nobody: "لم يعرفها أحد", next: "المسيرة التالية قادمة…", last: "كانت تلك الأخيرة", stat: "مسيرات تم التعرف عليها",
  },
},
  it: {
    countdown: {
      brand: ["Conto alla", "rovescia"], rule: "La stessa lista per entrambi. Chi dice per primo una risposta se la prende.", listOf: (n, of) => `Lista ${n} / ${of}`,
      found: (n, of) => `${n} su ${of} trovate`, placeholder: "Scrivi una risposta", nothing: "Nessuna risposta per ora",
      refused: { not_on_list: "Non è nella lista", already_taken: "Ce l’ha già il tuo avversario", already_yours: "Ce l’hai già" },
      closed: "Tempo scaduto", cleared: "Tutte le risposte trovate!", missed: "Nessuno ha detto", next: "Arriva la prossima lista…", last: "Era l’ultima lista", stat: "Risposte",
    },
    career: {
      brand: ["Carriera del", "calciatore"], rule: "La stessa carriera per entrambi. Chi nomina per primo il calciatore prende il punto.", careerOf: (n, of) => `${n} / ${of}`,
      question: "Di chi è questa carriera?", tries: (n) => (n === 1 ? "Ti resta 1 tentativo" : `Ti restano ${n} tentativi`), wrong: (n) => (n === 1 ? "Non è lui. Ti resta 1 tentativo" : `Non è lui. Ti restano ${n} tentativi`),
      pass: "Non lo so", passed: "Hai passato. Il tuo avversario ci sta ancora pensando…", out: "Tentativi finiti. Il tuo avversario ci sta ancora pensando…", rivalOut: "Il tuo avversario è fuori da questa",
      you: "L’hai detto prima tu!", rival: "L’ha detto prima il tuo avversario", nobody: "Nessuno l’ha indovinato", next: "Arriva la prossima carriera…", last: "Era l’ultima", stat: "Carriere indovinate",
    },
  },
};

export const claimCopy = (locale: string): ClaimCopy => COPY[asWordLocale(locale)];
export const brandOf = (words: readonly string[]): readonly [string, string] => [words[0] ?? "", words[1] ?? ""];
