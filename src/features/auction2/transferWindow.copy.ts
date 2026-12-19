import type { Locale } from '@/lib/i18n/messages';

/** The January transfer window of an Auction 2.0 league. `{x}` marks a value filled in by `fill`. */
export interface TransferWindowCopy {
  title: string;
  hint: string;
  money: string;
  rule: string;
  pickPlayer: string;
  pickOut: string;
  signFor: string;
  picked: string;
  skip: string;
  skipped: string;
  change: string;
  tooDear: string;
  noOffer: string;
  news: string;
  noDeals: string;
  dealLine: string;
  apps: string;
  /** The server refused the pick: the screen shows what it holds instead. */
  refused: string;
}

export const TRANSFER_WINDOW_COPY: Record<Locale, TransferWindowCopy> = {
  en: {
    title: 'January transfer window', hint: 'Your scouts found a club and season. Sign one of its players in place of one of yours.',
    money: 'Money left: {amount}', rule: 'You pay the fee from money you kept in the auction. The player you drop leaves for nothing. Round 2 and the final are played with your new squad.',
    pickPlayer: 'Pick a player', pickOut: 'Who makes way for {name}?', signFor: 'Sign for {fee}', picked: '{in} arrives for {fee}, {out} leaves.',
    skip: 'Sign nobody', skipped: 'You keep your squad as it is.', change: 'Change', tooDear: 'Too expensive', noOffer: 'Your scouts found nobody this time.',
    news: 'January signings', noDeals: 'Nobody signed anyone in January.', dealLine: '{in} in, {out} out · {fee}', apps: '{apps} apps · {goals} goals', refused: 'That signing didn’t go through. Pick again.',
  },
  ka: {
    title: 'იანვრის სატრანსფერო ფანჯარა', hint: 'სკაუტებმა კლუბი და სეზონი იპოვეს. ხელი მოაწერე მის ერთ ფეხბურთელს შენი ერთ-ერთის ნაცვლად.',
    money: 'დარჩენილი თანხა: {amount}', rule: 'საფასურს იხდი აუქციონზე შენახული ფულით. გაშვებული ფეხბურთელი უფასოდ მიდის. მეორე წრე და ფინალი ახალი შემადგენლობით ითამაშება.',
    pickPlayer: 'აირჩიე ფეხბურთელი', pickOut: 'ვინ დაუთმობს ადგილს {name}-ს?', signFor: 'ხელმოწერა {fee}-ად', picked: '{in} მოდის {fee}-ად, {out} მიდის.',
    skip: 'არავის ვყიდულობ', skipped: 'შემადგენლობა უცვლელი რჩება.', change: 'შეცვლა', tooDear: 'ძალიან ძვირია', noOffer: 'ამჯერად სკაუტებმა ვერავინ იპოვეს.',
    news: 'იანვრის ტრანსფერები', noDeals: 'იანვარში არავის უყიდია არავინ.', dealLine: '{in} მოვიდა, {out} წავიდა · {fee}', apps: '{apps} მატჩი · {goals} გოლი', refused: 'ეს ტრანსფერი არ შედგა. აირჩიე თავიდან.',
  },
  es: {
    title: 'Mercado de invierno', hint: 'Tus ojeadores encontraron un club y una temporada. Ficha a uno de sus jugadores en lugar de uno de los tuyos.',
    money: 'Te queda: {amount}', rule: 'Pagas el traspaso con el dinero que guardaste en la subasta. El jugador que sueltas se va gratis. La segunda vuelta y la final se juegan con tu nueva plantilla.',
    pickPlayer: 'Elige un jugador', pickOut: '¿Quién deja su sitio a {name}?', signFor: 'Fichar por {fee}', picked: '{in} llega por {fee}, {out} se va.',
    skip: 'No fichar a nadie', skipped: 'Mantienes tu plantilla tal como está.', change: 'Cambiar', tooDear: 'Demasiado caro', noOffer: 'Esta vez tus ojeadores no encontraron a nadie.',
    news: 'Fichajes de invierno', noDeals: 'Nadie fichó en el mercado de invierno.', dealLine: 'Llega {in}, se va {out} · {fee}', apps: '{apps} partidos · {goals} goles', refused: 'Ese fichaje no se pudo hacer. Elige otra vez.',
  },
  tr: {
    title: 'Ara transfer dönemi', hint: 'Scout’ların bir kulüp ve sezon buldu. Oyuncularından birinin yerine onun bir oyuncusunu al.',
    money: 'Kalan para: {amount}', rule: 'Bonservisi açık artırmada sakladığın parayla ödersin. Bıraktığın oyuncu bedelsiz gider. İkinci devre ve final yeni kadronla oynanır.',
    pickPlayer: 'Bir oyuncu seç', pickOut: '{name} için kim yer açacak?', signFor: '{fee} karşılığında al', picked: '{in} {fee} karşılığında geliyor, {out} gidiyor.',
    skip: 'Kimseyi alma', skipped: 'Kadronu olduğu gibi tutuyorsun.', change: 'Değiştir', tooDear: 'Çok pahalı', noOffer: 'Scout’ların bu kez kimseyi bulamadı.',
    news: 'Ara transferler', noDeals: 'Ara transfer döneminde kimse transfer yapmadı.', dealLine: '{in} geldi, {out} gitti · {fee}', apps: '{apps} maç · {goals} gol', refused: 'Bu transfer gerçekleşmedi. Yeniden seç.',
  },
  ru: {
    title: 'Зимнее трансферное окно', hint: 'Скауты нашли клуб и сезон. Подпиши одного из его игроков вместо одного из своих.',
    money: 'Осталось денег: {amount}', rule: 'Трансфер оплачивается деньгами, оставшимися после аукциона. Игрок, которого ты отпускаешь, уходит бесплатно. Второй круг и финал играются новым составом.',
    pickPlayer: 'Выбери игрока', pickOut: 'Кто уступит место игроку {name}?', signFor: 'Подписать за {fee}', picked: '{in} приходит за {fee}, {out} уходит.',
    skip: 'Никого не подписывать', skipped: 'Состав остаётся прежним.', change: 'Изменить', tooDear: 'Слишком дорого', noOffer: 'На этот раз скауты никого не нашли.',
    news: 'Зимние трансферы', noDeals: 'Зимой никто никого не подписал.', dealLine: '{in} пришёл, {out} ушёл · {fee}', apps: '{apps} матчей · {goals} голов', refused: 'Этот трансфер не прошёл. Выбери снова.',
  },
  pt: {
    title: 'Janela de transferências de janeiro', hint: 'Seus olheiros encontraram um clube e uma temporada. Contrate um dos jogadores dele no lugar de um dos seus.',
    money: 'Dinheiro restante: {amount}', rule: 'Você paga a transferência com o dinheiro que guardou no leilão. O jogador que você libera sai de graça. O returno e a final são jogados com o novo elenco.',
    pickPlayer: 'Escolha um jogador', pickOut: 'Quem cede o lugar para {name}?', signFor: 'Contratar por {fee}', picked: '{in} chega por {fee}, {out} sai.',
    skip: 'Não contratar ninguém', skipped: 'Você mantém o elenco como está.', change: 'Trocar', tooDear: 'Caro demais', noOffer: 'Desta vez seus olheiros não encontraram ninguém.',
    news: 'Contratações de janeiro', noDeals: 'Ninguém contratou ninguém em janeiro.', dealLine: 'Chega {in}, sai {out} · {fee}', apps: '{apps} jogos · {goals} gols', refused: 'Essa contratação não deu certo. Escolha de novo.',
  },
  de: {
    title: 'Wintertransferfenster', hint: 'Deine Scouts haben einen Verein und eine Saison gefunden. Verpflichte einen seiner Spieler für einen deiner eigenen.',
    money: 'Verbleibendes Geld: {amount}', rule: 'Die Ablöse zahlst du mit dem Geld, das du in der Auktion behalten hast. Der abgegebene Spieler geht ablösefrei. Rückrunde und Finale spielst du mit dem neuen Kader.',
    pickPlayer: 'Wähle einen Spieler', pickOut: 'Wer macht Platz für {name}?', signFor: 'Für {fee} verpflichten', picked: '{in} kommt für {fee}, {out} geht.',
    skip: 'Niemanden verpflichten', skipped: 'Du behältst deinen Kader, wie er ist.', change: 'Ändern', tooDear: 'Zu teuer', noOffer: 'Deine Scouts haben diesmal niemanden gefunden.',
    news: 'Wintertransfers', noDeals: 'Im Winter hat niemand einen Spieler verpflichtet.', dealLine: '{in} kommt, {out} geht · {fee}', apps: '{apps} Spiele · {goals} Tore', refused: 'Dieser Transfer hat nicht geklappt. Wähle neu.',
  },
  fr: {
    title: 'Mercato d’hiver', hint: 'Tes recruteurs ont trouvé un club et une saison. Recrute l’un de ses joueurs à la place de l’un des tiens.',
    money: 'Argent restant : {amount}', rule: 'Tu paies le transfert avec l’argent gardé pendant les enchères. Le joueur que tu libères part gratuitement. La phase retour et la finale se jouent avec ton nouvel effectif.',
    pickPlayer: 'Choisis un joueur', pickOut: 'Qui laisse sa place à {name} ?', signFor: 'Recruter pour {fee}', picked: '{in} arrive pour {fee}, {out} s’en va.',
    skip: 'Ne recruter personne', skipped: 'Tu gardes ton effectif tel quel.', change: 'Modifier', tooDear: 'Trop cher', noOffer: 'Tes recruteurs n’ont trouvé personne cette fois.',
    news: 'Recrues d’hiver', noDeals: 'Personne n’a recruté pendant le mercato d’hiver.', dealLine: '{in} arrive, {out} part · {fee}', apps: '{apps} matchs · {goals} buts', refused: 'Ce transfert n’a pas abouti. Choisis à nouveau.',
  },
  el: {
    title: 'Μεταγραφική περίοδος Ιανουαρίου', hint: 'Οι σκάουτερ σου βρήκαν μια ομάδα και μια σεζόν. Απόκτησε έναν παίκτη της στη θέση ενός δικού σου.',
    money: 'Υπόλοιπο χρημάτων: {amount}', rule: 'Πληρώνεις τη μεταγραφή με τα χρήματα που κράτησες στη δημοπρασία. Ο παίκτης που αφήνεις φεύγει ελεύθερος. Ο δεύτερος γύρος και ο τελικός παίζονται με το νέο σου ρόστερ.',
    pickPlayer: 'Διάλεξε παίκτη', pickOut: 'Ποιος αφήνει τη θέση του στον {name};', signFor: 'Απόκτηση για {fee}', picked: 'Ο {in} έρχεται για {fee}, ο {out} φεύγει.',
    skip: 'Καμία μεταγραφή', skipped: 'Κρατάς το ρόστερ ως έχει.', change: 'Αλλαγή', tooDear: 'Πολύ ακριβός', noOffer: 'Αυτή τη φορά οι σκάουτερ σου δεν βρήκαν κανέναν.',
    news: 'Μεταγραφές Ιανουαρίου', noDeals: 'Κανείς δεν έκανε μεταγραφή τον Ιανουάριο.', dealLine: 'Έρχεται ο {in}, φεύγει ο {out} · {fee}', apps: '{apps} συμμετοχές · {goals} γκολ', refused: 'Αυτή η μεταγραφή δεν ολοκληρώθηκε. Διάλεξε ξανά.',
  },
  it: {
    title: 'Mercato di gennaio', hint: 'I tuoi osservatori hanno trovato un club e una stagione. Ingaggia uno dei suoi giocatori al posto di uno dei tuoi.',
    money: 'Soldi rimasti: {amount}', rule: 'Paghi il cartellino con i soldi tenuti da parte all’asta. Il giocatore che lasci va via a costo zero. Il girone di ritorno e la finale si giocano con la nuova rosa.',
    pickPlayer: 'Scegli un giocatore', pickOut: 'Chi lascia il posto a {name}?', signFor: 'Ingaggia per {fee}', picked: '{in} arriva per {fee}, {out} se ne va.',
    skip: 'Non ingaggiare nessuno', skipped: 'Tieni la rosa così com’è.', change: 'Cambia', tooDear: 'Troppo caro', noOffer: 'Questa volta i tuoi osservatori non hanno trovato nessuno.',
    news: 'Acquisti di gennaio', noDeals: 'A gennaio nessuno ha ingaggiato nessuno.', dealLine: 'Arriva {in}, parte {out} · {fee}', apps: '{apps} presenze · {goals} gol', refused: 'Questo acquisto non è andato a buon fine. Scegli di nuovo.',
  },
  id: {
    title: 'Bursa transfer Januari', hint: 'Pemandumu menemukan sebuah klub dan musim. Rekrut satu pemainnya untuk menggantikan salah satu pemainmu.',
    money: 'Sisa uang: {amount}', rule: 'Kamu membayar biaya transfer dengan uang yang kamu simpan di lelang. Pemain yang kamu lepas pergi gratis. Putaran kedua dan final dimainkan dengan skuad barumu.',
    pickPlayer: 'Pilih pemain', pickOut: 'Siapa yang memberi tempat untuk {name}?', signFor: 'Rekrut seharga {fee}', picked: '{in} datang seharga {fee}, {out} pergi.',
    skip: 'Tidak merekrut siapa pun', skipped: 'Kamu mempertahankan skuadmu apa adanya.', change: 'Ubah', tooDear: 'Terlalu mahal', noOffer: 'Kali ini pemandumu tidak menemukan siapa pun.',
    news: 'Rekrutan Januari', noDeals: 'Tidak ada yang merekrut pemain di bulan Januari.', dealLine: '{in} masuk, {out} keluar · {fee}', apps: '{apps} laga · {goals} gol', refused: 'Transfer itu gagal. Pilih lagi.',
  },
  ar: {
    title: 'ميركاتو يناير', hint: 'وجد كشافوك ناديًا وموسمًا. تعاقد مع أحد لاعبيه بدلًا من أحد لاعبيك.',
    money: 'المال المتبقي: {amount}', rule: 'تدفع قيمة الصفقة من المال الذي احتفظت به في المزاد. اللاعب الذي تتخلى عنه يرحل مجانًا. يُلعب الدور الثاني والنهائي بتشكيلتك الجديدة.',
    pickPlayer: 'اختر لاعبًا', pickOut: 'من يترك مكانه لـ{name}؟', signFor: 'تعاقد مقابل {fee}', picked: 'ينضم {in} مقابل {fee}، ويرحل {out}.',
    skip: 'لا تتعاقد مع أحد', skipped: 'تحتفظ بتشكيلتك كما هي.', change: 'تغيير', tooDear: 'باهظ جدًا', noOffer: 'لم يجد كشافوك أحدًا هذه المرة.',
    news: 'صفقات يناير', noDeals: 'لم يتعاقد أحد مع أي لاعب في يناير.', dealLine: 'انضم {in} ورحل {out} · {fee}', apps: '{apps} مباراة · {goals} هدف', refused: 'لم تتم هذه الصفقة. اختر من جديد.',
  },
};

export const fill = (text: string, values: Record<string, string | number>): string => text.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));

export const transferWindowCopy = (locale: string): TransferWindowCopy => TRANSFER_WINDOW_COPY[(locale in TRANSFER_WINDOW_COPY ? locale : 'en') as Locale];
